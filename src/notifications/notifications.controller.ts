import { Body, Controller, Get, Patch, Param, Post, UseGuards } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { GetUser } from '../common/decorators/get-user.decorator';
import { SaveSubscriptionDto } from './dto/save-subscription.dto';

@Controller('api/notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get('my')
  getMyNotifications(@GetUser() user: { id: string }) {
    return this.notificationsService.getMyNotifications(user.id);
  }

  @Patch(':id/read')
  markAsRead(@Param('id') id: string, @GetUser() user: { id: string }) {
    return this.notificationsService.markAsRead(id, user.id);
  }

  @Patch('read-all')
  markAllAsRead(@GetUser() user: { id: string }) {
    return this.notificationsService.markAllAsRead(user.id);
  }

  @Post('subscribe')
  saveSubscription(
    @GetUser() user: { id: string },
    @Body() dto: SaveSubscriptionDto,
  ) {
    return this.notificationsService.saveSubscription(user.id, dto);
  }
}