import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { TruckType } from '@prisma/client';

export class UpdateDriverProfileDto {
  truckType?: TruckType;
  capacityTons?: number;
  capacityCubicM?: number;
  plateNumber?: string;
  vehicleYear?: number;
  vehicleModel?: string;
  licenseNumber?: string;
  serviceRadiusKm?: number;
}

@Injectable()
export class DriversService {
  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
  ) {}

  async getProfile(userId: string) {
    const profile = await this.prisma.driverProfile.findUnique({
      where: { userId },
      include: { user: { select: { id: true, name: true, email: true, phone: true, avatarUrl: true } } },
    });
    if (!profile) throw new NotFoundException('Driver profile not found');
    return profile;
  }

  async updateProfile(userId: string, dto: UpdateDriverProfileDto) {
    return this.prisma.driverProfile.update({
      where: { userId },
      data: dto,
    });
  }

  async setOnline(userId: string, isOnline: boolean) {
    const profile = await this.prisma.driverProfile.update({
      where: { userId },
      data: { isOnline },
    });
    if (isOnline) {
      await this.redis.setDriverOnline(profile.id);
    } else {
      await this.redis.setDriverOffline(profile.id);
    }
    return { isOnline };
  }

  async updateLocation(userId: string, lat: number, lng: number) {
    const profile = await this.prisma.driverProfile.update({
      where: { userId },
      data: { currentLat: lat, currentLng: lng, lastLocationAt: new Date() },
    });
    await this.redis.setDriverLocation(profile.id, lat, lng);
    return { lat, lng };
  }

  async getEarnings(userId: string) {
    const profile = await this.prisma.driverProfile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException();

    const trips = await this.prisma.trip.findMany({
      where: { driverId: profile.id, status: 'COMPLETED' },
      include: { order: { select: { materialType: true, createdAt: true } } },
      orderBy: { deliveredAt: 'desc' },
    });

    const totalEarnings = trips.reduce((s, t) => s + (t.driverPayoutUsd || 0), 0);
    const thisMonth = trips.filter(
      (t) =>
        t.deliveredAt &&
        t.deliveredAt >= new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    );

    return {
      totalEarnings: Math.round(totalEarnings * 100) / 100,
      monthEarnings: Math.round(
        thisMonth.reduce((s, t) => s + (t.driverPayoutUsd || 0), 0) * 100,
      ) / 100,
      totalTrips: trips.length,
      rating: profile.rating,
      recentTrips: trips.slice(0, 10),
    };
  }

  async getNearbyOnlineDrivers(lat: number, lng: number, radiusKm = 50) {
    const profiles = await this.prisma.driverProfile.findMany({
      where: { isOnline: true, isVerified: true },
      include: { user: { select: { name: true, avatarUrl: true } } },
    });

    const R = 6371;
    return profiles
      .filter((p) => {
        if (!p.currentLat || !p.currentLng) return false;
        const dLat = ((p.currentLat - lat) * Math.PI) / 180;
        const dLng = ((p.currentLng - lng) * Math.PI) / 180;
        const a =
          Math.sin(dLat / 2) ** 2 +
          Math.cos((lat * Math.PI) / 180) *
            Math.cos((p.currentLat * Math.PI) / 180) *
            Math.sin(dLng / 2) ** 2;
        const dist = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return dist <= Math.min(radiusKm, p.serviceRadiusKm);
      })
      .map((p) => ({
        id: p.id,
        name: p.user.name,
        avatarUrl: p.user.avatarUrl,
        truckType: p.truckType,
        capacityTons: p.capacityTons,
        rating: p.rating,
        lat: p.currentLat,
        lng: p.currentLng,
      }));
  }
}
