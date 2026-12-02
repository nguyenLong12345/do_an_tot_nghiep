import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { QueryNotificationDto } from './dto/query-notification.dto';
import {
  BroadcastNotificationDto,
  QueryBroadcastHistoryDto,
} from './dto/broadcast-notification.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/constants/system.constant';

@ApiTags('Notifications')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @ApiOperation({
    summary: 'Lấy danh sách thông báo cá nhân của người dùng hiện tại',
  })
  @ApiResponse({
    status: 200,
    description: 'Lấy danh sách thông báo thành công',
  })
  async findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: QueryNotificationDto,
  ) {
    return this.notificationsService.findAll(user.id, query);
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Lấy số lượng thông báo chưa đọc của người dùng' })
  @ApiResponse({
    status: 200,
    description: 'Lấy số thông báo chưa đọc thành công',
  })
  async getUnreadCount(@CurrentUser() user: AuthenticatedUser) {
    return this.notificationsService.getUnreadCount(user.id);
  }

  @Post('broadcast')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Admin phát thông báo hệ thống tới các đối tượng theo phạm vi',
  })
  @ApiResponse({
    status: 201,
    description: 'Phát thông báo hệ thống thành công',
  })
  async broadcast(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: BroadcastNotificationDto,
  ) {
    return this.notificationsService.broadcast(user.id, dto);
  }

  @Get('broadcast/history')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Admin lấy lịch sử các thông báo hệ thống đã phát',
  })
  @ApiResponse({
    status: 200,
    description: 'Lấy lịch sử thông báo phát thành công',
  })
  async getBroadcastHistory(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: QueryBroadcastHistoryDto,
  ) {
    return this.notificationsService.getBroadcastHistory(user.id, query);
  }

  @Patch('read-all')
  @ApiOperation({ summary: 'Đánh dấu tất cả thông báo là đã đọc' })
  @ApiResponse({
    status: 200,
    description: 'Đã đánh dấu tất cả thông báo là đã đọc',
  })
  async markAllAsRead(@CurrentUser() user: AuthenticatedUser) {
    return this.notificationsService.markAllAsRead(user.id);
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Đánh dấu một thông báo cụ thể là đã đọc' })
  @ApiResponse({ status: 200, description: 'Đã đánh dấu thông báo là đã đọc' })
  async markAsRead(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.notificationsService.markAsRead(user.id, id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Xóa một thông báo' })
  @ApiResponse({ status: 200, description: 'Đã xóa thông báo thành công' })
  async delete(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.notificationsService.delete(user.id, id);
  }
}
