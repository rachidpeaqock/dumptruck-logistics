import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderStatus, PricingModel, UserRole } from '@prisma/client';

const COMMISSION_RATE = 0.15; // 15% platform fee
const BASE_RATE_PER_KM = 2.5; // USD per km
const BASE_RATE_PER_TON = 8.0; // USD per ton

@Injectable()
export class OrdersService {
  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
  ) {}

  // Haversine distance in km
  private calcDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  calcFixedPrice(dto: CreateOrderDto): number {
    const distKm = this.calcDistance(
      dto.pickupLat,
      dto.pickupLng,
      dto.dropoffLat,
      dto.dropoffLng,
    );
    const quantityTons = dto.unit === 'TONS' ? dto.quantity : dto.quantity * 1.5;
    return Math.round((BASE_RATE_PER_KM * distKm + BASE_RATE_PER_TON * quantityTons) * 100) / 100;
  }

  async create(customerId: string, dto: CreateOrderDto) {
    const distKm = this.calcDistance(
      dto.pickupLat,
      dto.pickupLng,
      dto.dropoffLat,
      dto.dropoffLng,
    );

    const fixedPrice =
      dto.pricingModel === PricingModel.FIXED ? this.calcFixedPrice(dto) : undefined;

    const order = await this.prisma.order.create({
      data: {
        customerId,
        materialType: dto.materialType,
        quantity: dto.quantity,
        unit: dto.unit,
        materialNotes: dto.materialNotes,
        pickupAddress: dto.pickupAddress,
        pickupLat: dto.pickupLat,
        pickupLng: dto.pickupLng,
        dropoffAddress: dto.dropoffAddress,
        dropoffLat: dto.dropoffLat,
        dropoffLng: dto.dropoffLng,
        estimatedDistanceKm: distKm,
        pricingModel: dto.pricingModel,
        budgetAmount: dto.pricingModel === PricingModel.BIDDING ? dto.budgetAmount : fixedPrice,
        status: dto.pricingModel === PricingModel.BIDDING ? OrderStatus.BIDDING : OrderStatus.PENDING,
        scheduledFor: dto.scheduledFor ? new Date(dto.scheduledFor) : null,
        isMultiTrip: dto.isMultiTrip || false,
        tripCount: dto.tripCount || 1,
      },
      include: { customer: { select: { id: true, name: true, email: true } } },
    });

    return order;
  }

  async findAll(userId: string, role: UserRole, query: any = {}) {
    const where: any = {};

    if (role === UserRole.CUSTOMER) {
      where.customerId = userId;
    } else if (role === UserRole.DRIVER) {
      const profile = await this.prisma.driverProfile.findUnique({ where: { userId } });
      if (!profile) return [];
      // Drivers see matched orders or open orders
      if (query.mine) {
        where.driverId = profile.id;
      } else {
        where.status = { in: [OrderStatus.PENDING, OrderStatus.BIDDING] };
      }
    }

    if (query.status) where.status = query.status;

    return this.prisma.order.findMany({
      where,
      include: {
        customer: { select: { id: true, name: true, avatarUrl: true } },
        driver: {
          include: { user: { select: { id: true, name: true, avatarUrl: true } } },
        },
        bids: true,
        _count: { select: { bids: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, userId: string, role: UserRole) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        customer: { select: { id: true, name: true, phone: true, avatarUrl: true } },
        driver: {
          include: { user: { select: { id: true, name: true, phone: true, avatarUrl: true } } },
        },
        bids: {
          include: {
            driver: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
        trip: true,
      },
    });

    if (!order) throw new NotFoundException('Order not found');

    // Authorization
    if (role === UserRole.CUSTOMER && order.customerId !== userId) {
      throw new ForbiddenException();
    }

    return order;
  }

  async updateStatus(
    orderId: string,
    userId: string,
    role: UserRole,
    status: OrderStatus,
    extra?: Partial<any>,
  ) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundException('Order not found');

    const validTransitions = this.getAllowedTransitions(role, order.status);
    if (!validTransitions.includes(status)) {
      throw new BadRequestException(
        `Cannot transition from ${order.status} to ${status}`,
      );
    }

    const data: any = { status, ...extra };
    if (status === OrderStatus.MATCHED) data.matchedAt = new Date();
    if (status === OrderStatus.IN_TRANSIT) data.pickedUpAt = new Date();
    if (status === OrderStatus.DELIVERED) data.deliveredAt = new Date();

    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data,
    });

    // Notify customer
    if (role === UserRole.DRIVER) {
      await this.notifications.create(order.customerId, {
        title: 'Order Update',
        body: `Your order status is now: ${status}`,
        type: 'ORDER_STATUS',
        data: { orderId },
      });
    }

    return updated;
  }

  async cancelOrder(orderId: string, userId: string, role: UserRole) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundException();

    if (role === UserRole.CUSTOMER && order.customerId !== userId) throw new ForbiddenException();

    const cancellable: OrderStatus[] = [
      OrderStatus.PENDING,
      OrderStatus.BIDDING,
      OrderStatus.MATCHED,
    ];
    if (!cancellable.includes(order.status)) {
      throw new BadRequestException('Cannot cancel an order in progress');
    }

    return this.prisma.order.update({
      where: { id: orderId },
      data: { status: OrderStatus.CANCELLED },
    });
  }

  async getPriceEstimate(dto: CreateOrderDto) {
    const price = this.calcFixedPrice(dto);
    const dist = this.calcDistance(
      dto.pickupLat,
      dto.pickupLng,
      dto.dropoffLat,
      dto.dropoffLng,
    );
    return {
      estimatedPrice: price,
      distanceKm: Math.round(dist * 10) / 10,
      breakdown: {
        distanceCost: Math.round(BASE_RATE_PER_KM * dist * 100) / 100,
        loadCost: Math.round(BASE_RATE_PER_TON * dto.quantity * 100) / 100,
        platformFee: Math.round(price * COMMISSION_RATE * 100) / 100,
      },
    };
  }

  private getAllowedTransitions(role: UserRole, current: OrderStatus): OrderStatus[] {
    const map: Record<string, Record<string, OrderStatus[]>> = {
      DRIVER: {
        MATCHED: [OrderStatus.EN_ROUTE_PICKUP],
        EN_ROUTE_PICKUP: [OrderStatus.AT_PICKUP],
        AT_PICKUP: [OrderStatus.IN_TRANSIT],
        IN_TRANSIT: [OrderStatus.DELIVERED],
      },
      CUSTOMER: {
        DELIVERED: [OrderStatus.CONFIRMED],
        PENDING: [OrderStatus.CANCELLED],
        BIDDING: [OrderStatus.CANCELLED],
        MATCHED: [OrderStatus.CANCELLED],
      },
      ADMIN: {
        DELIVERED: [OrderStatus.CONFIRMED, OrderStatus.DISPUTED],
        DISPUTED: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
      },
    };
    return map[role]?.[current] || [];
  }
}
