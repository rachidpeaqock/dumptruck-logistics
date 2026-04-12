import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { DriversService } from '../drivers/drivers.service';
import { RedisService } from '../redis/redis.service';

interface AuthSocket extends Socket {
  userId: string;
  userRole: string;
  driverProfileId?: string;
}

@WebSocketGateway({
  namespace: 'tracking',
  cors: { origin: '*', credentials: true },
})
export class TrackingGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  // Map socket.id → userId for cleanup
  private socketUserMap = new Map<string, string>();
  // Map orderId → Set of socketIds watching it
  private orderWatchers = new Map<string, Set<string>>();

  constructor(
    private jwt: JwtService,
    private config: ConfigService,
    private driversService: DriversService,
    private redis: RedisService,
  ) {}

  async handleConnection(client: AuthSocket) {
    try {
      const token =
        client.handshake.auth?.token ||
        client.handshake.headers?.authorization?.replace('Bearer ', '');

      const payload = this.jwt.verify(token, {
        secret: this.config.get('JWT_SECRET', 'dumptruck-secret-change-in-prod'),
      });

      client.userId = payload.sub;
      client.userRole = payload.role;
      this.socketUserMap.set(client.id, payload.sub);

      // Auto-join personal room for targeted events
      client.join(`user:${payload.sub}`);
      client.emit('connected', { userId: payload.sub, role: payload.role });
    } catch {
      client.disconnect();
    }
  }

  async handleDisconnect(client: AuthSocket) {
    this.socketUserMap.delete(client.id);
    // Clean up order watchers
    this.orderWatchers.forEach((watchers) => watchers.delete(client.id));

    // If driver, mark offline
    if (client.userRole === 'DRIVER' && client.userId) {
      try {
        await this.driversService.setOnline(client.userId, false);
      } catch {}
    }
  }

  // ── Driver: push live location ─────────────────────────────────────────────

  @SubscribeMessage('driver:location')
  async handleDriverLocation(
    @ConnectedSocket() client: AuthSocket,
    @MessageBody() data: { lat: number; lng: number; orderId?: string },
  ) {
    if (client.userRole !== 'DRIVER') return;

    await this.driversService.updateLocation(client.userId, data.lat, data.lng);

    // Broadcast to anyone tracking this driver's order
    if (data.orderId) {
      this.server.to(`order:${data.orderId}`).emit('driver:location_update', {
        orderId: data.orderId,
        lat: data.lat,
        lng: data.lng,
        timestamp: Date.now(),
      });
    }
  }

  // ── Driver: toggle availability ────────────────────────────────────────────

  @SubscribeMessage('driver:availability')
  async handleAvailability(
    @ConnectedSocket() client: AuthSocket,
    @MessageBody() data: { isOnline: boolean },
  ) {
    if (client.userRole !== 'DRIVER') return;
    await this.driversService.setOnline(client.userId, data.isOnline);
    client.emit('driver:availability_updated', { isOnline: data.isOnline });
  }

  // ── Customer: subscribe to order tracking ─────────────────────────────────

  @SubscribeMessage('order:watch')
  handleWatchOrder(
    @ConnectedSocket() client: AuthSocket,
    @MessageBody() data: { orderId: string },
  ) {
    client.join(`order:${data.orderId}`);
    if (!this.orderWatchers.has(data.orderId)) {
      this.orderWatchers.set(data.orderId, new Set());
    }
    this.orderWatchers.get(data.orderId).add(client.id);
    client.emit('order:watching', { orderId: data.orderId });
  }

  @SubscribeMessage('order:unwatch')
  handleUnwatchOrder(
    @ConnectedSocket() client: AuthSocket,
    @MessageBody() data: { orderId: string },
  ) {
    client.leave(`order:${data.orderId}`);
    this.orderWatchers.get(data.orderId)?.delete(client.id);
  }

  // ── Broadcast order status change (called internally) ─────────────────────

  broadcastOrderStatus(orderId: string, status: string, extra?: any) {
    this.server.to(`order:${orderId}`).emit('order:status_update', {
      orderId,
      status,
      timestamp: Date.now(),
      ...extra,
    });
  }

  // ── Broadcast new order to drivers in area (called internally) ────────────

  broadcastNewOrder(order: any) {
    this.server.emit('marketplace:new_order', order);
  }

  // ── Broadcast new bid to customer ─────────────────────────────────────────

  broadcastNewBid(customerId: string, bid: any) {
    this.server.to(`user:${customerId}`).emit('bid:new', bid);
  }

  // ── Chat between driver and customer for an order ─────────────────────────

  @SubscribeMessage('chat:send')
  handleChat(
    @ConnectedSocket() client: AuthSocket,
    @MessageBody() data: { orderId: string; message: string },
  ) {
    const msg = {
      from: client.userId,
      role: client.userRole,
      message: data.message,
      timestamp: Date.now(),
    };
    this.server.to(`order:${data.orderId}`).emit('chat:message', msg);
  }
}
