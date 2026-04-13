import { Injectable, OnDestroy } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { Observable, Subject } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class SocketService implements OnDestroy {
  private socket: Socket | null = null;

  constructor(private auth: AuthService) {}

  connect() {
    if (this.socket?.connected) return;
    this.socket = io(`${environment.wsUrl}/tracking`, {
      path: environment.wsPath,
      auth: { token: this.auth.token },
    });
    this.socket.on('connect_error', (err) => console.warn('Socket error:', err.message));
  }

  disconnect() {
    this.socket?.disconnect();
    this.socket = null;
  }

  emit(event: string, data?: any) {
    this.socket?.emit(event, data);
  }

  on<T>(event: string): Observable<T> {
    return new Observable((obs) => {
      this.socket?.on(event, (data: T) => obs.next(data));
    });
  }

  // Watch an order for real-time location + status updates
  watchOrder(orderId: string) {
    this.emit('order:watch', { orderId });
  }

  unwatchOrder(orderId: string) {
    this.emit('order:unwatch', { orderId });
  }

  // Driver: push location
  sendLocation(lat: number, lng: number, orderId?: string) {
    this.emit('driver:location', { lat, lng, orderId });
  }

  // Driver: toggle availability
  setAvailability(isOnline: boolean) {
    this.emit('driver:availability', { isOnline });
  }

  // Chat
  sendChatMessage(orderId: string, message: string) {
    this.emit('chat:send', { orderId, message });
  }

  onLocationUpdate() {
    return this.on<{ orderId: string; lat: number; lng: number; timestamp: number }>('driver:location_update');
  }

  onOrderStatus() {
    return this.on<{ orderId: string; status: string; timestamp: number }>('order:status_update');
  }

  onNewOrder() {
    return this.on<any>('marketplace:new_order');
  }

  onNewBid() {
    return this.on<any>('bid:new');
  }

  onChatMessage() {
    return this.on<{ from: string; role: string; message: string; timestamp: number }>('chat:message');
  }

  ngOnDestroy() {
    this.disconnect();
  }
}
