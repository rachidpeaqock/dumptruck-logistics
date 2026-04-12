import { Controller, Get, Patch, Post, Body, UseGuards, Request } from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('profile')
  getProfile(@Request() req) {
    return this.usersService.getProfile(req.user.sub);
  }

  @Patch('profile')
  updateProfile(
    @Request() req,
    @Body() body: { name?: string; phone?: string; avatarUrl?: string },
  ) {
    return this.usersService.updateProfile(req.user.sub, body);
  }

  @Post('reviews')
  submitReview(
    @Request() req,
    @Body()
    body: {
      tripId: string;
      revieweeId: string;
      rating: number;
      comment?: string;
      isDriver: boolean;
    },
  ) {
    return this.usersService.submitReview(
      req.user.sub,
      body.tripId,
      body.revieweeId,
      body.rating,
      body.comment,
      body.isDriver,
    );
  }
}
