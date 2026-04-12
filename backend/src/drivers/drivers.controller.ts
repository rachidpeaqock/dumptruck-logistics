import { Controller, Get, Patch, Body, UseGuards, Request, Query } from '@nestjs/common';
import { DriversService, UpdateDriverProfileDto } from './drivers.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UserRole } from '@prisma/client';

@Controller('drivers')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DriversController {
  constructor(private driversService: DriversService) {}

  @Get('profile')
  @Roles(UserRole.DRIVER)
  getProfile(@Request() req) {
    return this.driversService.getProfile(req.user.sub);
  }

  @Patch('profile')
  @Roles(UserRole.DRIVER)
  updateProfile(@Request() req, @Body() dto: UpdateDriverProfileDto) {
    return this.driversService.updateProfile(req.user.sub, dto);
  }

  @Patch('availability')
  @Roles(UserRole.DRIVER)
  setAvailability(@Request() req, @Body() body: { isOnline: boolean }) {
    return this.driversService.setOnline(req.user.sub, body.isOnline);
  }

  @Patch('location')
  @Roles(UserRole.DRIVER)
  updateLocation(@Request() req, @Body() body: { lat: number; lng: number }) {
    return this.driversService.updateLocation(req.user.sub, body.lat, body.lng);
  }

  @Get('earnings')
  @Roles(UserRole.DRIVER)
  getEarnings(@Request() req) {
    return this.driversService.getEarnings(req.user.sub);
  }

  @Get('nearby')
  getNearby(@Query('lat') lat: string, @Query('lng') lng: string, @Query('radius') radius?: string) {
    return this.driversService.getNearbyOnlineDrivers(
      parseFloat(lat),
      parseFloat(lng),
      radius ? parseFloat(radius) : 50,
    );
  }
}
