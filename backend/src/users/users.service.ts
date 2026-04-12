import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async getProfile(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        phone: true,
        name: true,
        avatarUrl: true,
        role: true,
        plan: true,
        createdAt: true,
        driverProfile: true,
      },
    });
  }

  async updateProfile(userId: string, data: { name?: string; phone?: string; avatarUrl?: string }) {
    return this.prisma.user.update({
      where: { id: userId },
      data,
      select: { id: true, name: true, phone: true, avatarUrl: true },
    });
  }

  async submitReview(
    reviewerId: string,
    tripId: string,
    revieweeId: string,
    rating: number,
    comment: string,
    isDriver: boolean,
  ) {
    return this.prisma.review.create({
      data: { tripId, reviewerId, revieweeId, rating, comment, isDriver },
    });
  }
}
