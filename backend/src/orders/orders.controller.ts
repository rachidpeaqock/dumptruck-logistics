import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { OrderStatus, UserRole } from '@prisma/client';

@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrdersController {
  constructor(private ordersService: OrdersService) {}

  @Post('estimate')
  estimate(@Body() dto: CreateOrderDto) {
    return this.ordersService.getPriceEstimate(dto);
  }

  @Post()
  @Roles(UserRole.CUSTOMER)
  create(@Request() req, @Body() dto: CreateOrderDto) {
    return this.ordersService.create(req.user.sub, dto);
  }

  @Get()
  findAll(@Request() req, @Query() query: any) {
    return this.ordersService.findAll(req.user.sub, req.user.role, query);
  }

  @Get(':id')
  findOne(@Request() req, @Param('id') id: string) {
    return this.ordersService.findOne(id, req.user.sub, req.user.role);
  }

  @Patch(':id/status')
  updateStatus(
    @Request() req,
    @Param('id') id: string,
    @Body() body: { status: OrderStatus; deliveryPhotoUrl?: string; deliveryNotes?: string },
  ) {
    return this.ordersService.updateStatus(id, req.user.sub, req.user.role, body.status, {
      deliveryPhotoUrl: body.deliveryPhotoUrl,
      deliveryNotes: body.deliveryNotes,
    });
  }

  @Delete(':id')
  cancel(@Request() req, @Param('id') id: string) {
    return this.ordersService.cancelOrder(id, req.user.sub, req.user.role);
  }
}
