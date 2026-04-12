import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { BidStatus, OrderStatus, PricingModel } from '@prisma/client';

@Injectable()
export class BidsService {
  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
  ) {}

  async submitBid(driverUserId: string, orderId: string, amount: number, etaMinutes?: number, note?: string) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundException('Order not found');
    if (order.pricingModel !== PricingModel.BIDDING) {
      throw new BadRequestException('Order does not accept bids');
    }
    if (order.status !== OrderStatus.BIDDING && order.status !== OrderStatus.PENDING) {
      throw new BadRequestException('Order is not accepting bids');
    }

    const profile = await this.prisma.driverProfile.findUnique({ where: { userId: driverUserId } });
    if (!profile) throw new NotFoundException('Driver profile not found');

    const existing = await this.prisma.bid.findUnique({
      where: { orderId_driverId: { orderId, driverId: driverUserId } },
    });
    if (existing && existing.status === BidStatus.PENDING) {
      throw new ConflictException('You already placed a bid on this order');
    }

    const bid = await this.prisma.bid.upsert({
      where: { orderId_driverId: { orderId, driverId: driverUserId } },
      create: { orderId, driverId: driverUserId, amount, etaMinutes, note },
      update: { amount, etaMinutes, note, status: BidStatus.PENDING },
    });

    // Notify customer
    await this.notifications.create(order.customerId, {
      title: 'New Bid Received',
      body: `A driver offered $${amount} for your order`,
      type: 'BID_RECEIVED',
      data: { orderId, bidId: bid.id },
    });

    return bid;
  }

  async getBidsForOrder(orderId: string, userId: string) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundException();
    if (order.customerId !== userId) throw new ForbiddenException();

    return this.prisma.bid.findMany({
      where: { orderId, status: BidStatus.PENDING },
      include: {
        driver: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            driverProfile: {
              select: { truckType: true, capacityTons: true, rating: true, totalTrips: true },
            },
          },
        },
      },
      orderBy: { amount: 'asc' },
    });
  }

  async acceptBid(orderId: string, bidId: string, customerId: string) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundException();
    if (order.customerId !== customerId) throw new ForbiddenException();

    const bid = await this.prisma.bid.findUnique({
      where: { id: bidId },
      include: { driver: { include: { driverProfile: true } } },
    });
    if (!bid || bid.orderId !== orderId) throw new NotFoundException('Bid not found');

    const driverProfile = bid.driver.driverProfile;
    if (!driverProfile) throw new BadRequestException('Driver has no profile');

    // Accept this bid, reject others
    await this.prisma.$transaction([
      this.prisma.bid.update({
        where: { id: bidId },
        data: { status: BidStatus.ACCEPTED },
      }),
      this.prisma.bid.updateMany({
        where: { orderId, id: { not: bidId } },
        data: { status: BidStatus.REJECTED },
      }),
      this.prisma.order.update({
        where: { id: orderId },
        data: {
          status: OrderStatus.MATCHED,
          driverId: driverProfile.id,
          acceptedPrice: bid.amount,
          matchedAt: new Date(),
        },
      }),
    ]);

    // Create trip record
    await this.prisma.trip.create({
      data: { orderId, driverId: driverProfile.id },
    });

    // Notify driver
    await this.notifications.create(bid.driverId, {
      title: 'Bid Accepted!',
      body: `Your bid of $${bid.amount} was accepted. Head to pickup!`,
      type: 'BID_ACCEPTED',
      data: { orderId },
    });

    return { message: 'Bid accepted', orderId };
  }

  async withdrawBid(driverUserId: string, bidId: string) {
    const bid = await this.prisma.bid.findUnique({ where: { id: bidId } });
    if (!bid) throw new NotFoundException();
    if (bid.driverId !== driverUserId) throw new ForbiddenException();
    if (bid.status !== BidStatus.PENDING) throw new BadRequestException('Cannot withdraw this bid');

    return this.prisma.bid.update({
      where: { id: bidId },
      data: { status: BidStatus.WITHDRAWN },
    });
  }

  // Auto-assign driver for FIXED price orders
  async autoAssign(orderId: string) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order || order.pricingModel !== 'FIXED') return null;

    // Find nearest online verified driver
    const drivers = await this.prisma.driverProfile.findMany({
      where: { isOnline: true, isVerified: true },
    });

    if (drivers.length === 0) return null;

    // Simple: pick driver with most trips (most experienced)
    const best = drivers.sort((a, b) => b.totalTrips - a.totalTrips)[0];

    await this.prisma.$transaction([
      this.prisma.order.update({
        where: { id: orderId },
        data: {
          status: OrderStatus.MATCHED,
          driverId: best.id,
          acceptedPrice: order.budgetAmount,
          matchedAt: new Date(),
        },
      }),
      this.prisma.trip.create({
        data: { orderId, driverId: best.id },
      }),
    ]);

    return best;
  }
}
