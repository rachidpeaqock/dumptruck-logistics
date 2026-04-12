import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards } from '@nestjs/common';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UserRole, OrderStatus } from '@prisma/client';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminController {
  constructor(private adminService: AdminService) {}

  @Get('stats')
  getStats() {
    return this.adminService.getDashboardStats();
  }

  @Get('fleet')
  getFleet() {
    return this.adminService.getFleet();
  }

  @Get('orders')
  getAllOrders(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: OrderStatus,
  ) {
    return this.adminService.getAllOrders(
      page ? parseInt(page) : 1,
      limit ? parseInt(limit) : 20,
      status,
    );
  }

  @Get('pricing-zones')
  getPricingZones() {
    return this.adminService.getPricingZones();
  }

  @Post('pricing-zones')
  upsertPricingZone(@Body() body: any) {
    return this.adminService.upsertPricingZone(body);
  }

  @Patch('drivers/:id/verify')
  verifyDriver(@Param('id') id: string, @Body() body: { isVerified: boolean }) {
    return this.adminService.verifyDriver(id, body.isVerified);
  }
}
