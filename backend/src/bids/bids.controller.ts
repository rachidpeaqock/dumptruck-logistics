import { Controller, Get, Post, Delete, Body, Param, UseGuards, Request } from '@nestjs/common';
import { BidsService } from './bids.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UserRole } from '@prisma/client';

@Controller('bids')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BidsController {
  constructor(private bidsService: BidsService) {}

  @Post()
  @Roles(UserRole.DRIVER)
  submit(
    @Request() req,
    @Body() body: { orderId: string; amount: number; etaMinutes?: number; note?: string },
  ) {
    return this.bidsService.submitBid(
      req.user.sub,
      body.orderId,
      body.amount,
      body.etaMinutes,
      body.note,
    );
  }

  @Get('order/:orderId')
  @Roles(UserRole.CUSTOMER)
  getBidsForOrder(@Request() req, @Param('orderId') orderId: string) {
    return this.bidsService.getBidsForOrder(orderId, req.user.sub);
  }

  @Post(':bidId/accept')
  @Roles(UserRole.CUSTOMER)
  acceptBid(
    @Request() req,
    @Param('bidId') bidId: string,
    @Body() body: { orderId: string },
  ) {
    return this.bidsService.acceptBid(body.orderId, bidId, req.user.sub);
  }

  @Delete(':bidId')
  @Roles(UserRole.DRIVER)
  withdrawBid(@Request() req, @Param('bidId') bidId: string) {
    return this.bidsService.withdrawBid(req.user.sub, bidId);
  }
}
