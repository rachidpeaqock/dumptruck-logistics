import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { OrderStatus } from '@prisma/client';

@Injectable()
export class AdminService {
  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
  ) {}

  async getDashboardStats() {
    const [
      totalUsers,
      totalDrivers,
      onlineDriverIds,
      totalOrders,
      activeOrders,
      completedOrders,
      revenue,
    ] = await Promise.all([
      this.prisma.user.count({ where: { role: 'CUSTOMER' } }),
      this.prisma.driverProfile.count(),
      this.redis.getOnlineDrivers(),
      this.prisma.order.count(),
      this.prisma.order.count({
        where: { status: { in: [OrderStatus.MATCHED, OrderStatus.EN_ROUTE_PICKUP, OrderStatus.AT_PICKUP, OrderStatus.IN_TRANSIT] } },
      }),
      this.prisma.order.count({ where: { status: OrderStatus.CONFIRMED } }),
      this.prisma.trip.aggregate({
        _sum: { platformFeeUsd: true },
        where: { status: 'COMPLETED' },
      }),
    ]);

    // Orders per day (last 7 days)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentOrders = await this.prisma.order.findMany({
      where: { createdAt: { gte: sevenDaysAgo } },
      select: { createdAt: true, status: true, acceptedPrice: true },
    });

    const dailyStats: Record<string, { orders: number; revenue: number }> = {};
    recentOrders.forEach((o) => {
      const day = o.createdAt.toISOString().split('T')[0];
      if (!dailyStats[day]) dailyStats[day] = { orders: 0, revenue: 0 };
      dailyStats[day].orders++;
      if (o.status === OrderStatus.CONFIRMED && o.acceptedPrice) {
        dailyStats[day].revenue += o.acceptedPrice;
      }
    });

    // Material distribution
    const materialDist = await this.prisma.order.groupBy({
      by: ['materialType'],
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
    });

    return {
      overview: {
        totalCustomers: totalUsers,
        totalDrivers,
        onlineDrivers: onlineDriverIds.length,
        totalOrders,
        activeOrders,
        completedOrders,
        platformRevenue: Math.round((revenue._sum.platformFeeUsd || 0) * 100) / 100,
      },
      dailyStats: Object.entries(dailyStats)
        .map(([date, data]) => ({ date, ...data }))
        .sort((a, b) => a.date.localeCompare(b.date)),
      materialDistribution: materialDist.map((m) => ({
        material: m.materialType,
        count: m._count.id,
      })),
    };
  }

  async getFleet() {
    return this.prisma.driverProfile.findMany({
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, avatarUrl: true } },
      },
      orderBy: { isOnline: 'desc' },
    });
  }

  async getAllOrders(page = 1, limit = 20, status?: OrderStatus) {
    const where = status ? { status } : {};
    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        include: {
          customer: { select: { id: true, name: true } },
          driver: { include: { user: { select: { id: true, name: true } } } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.order.count({ where }),
    ]);
    return { orders, total, page, limit, pages: Math.ceil(total / limit) };
  }

  async getPricingZones() {
    return this.prisma.pricingZone.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async upsertPricingZone(data: any) {
    if (data.id) {
      return this.prisma.pricingZone.update({ where: { id: data.id }, data });
    }
    return this.prisma.pricingZone.create({ data });
  }

  async verifyDriver(driverProfileId: string, isVerified: boolean) {
    return this.prisma.driverProfile.update({
      where: { id: driverProfileId },
      data: { isVerified },
    });
  }
}
