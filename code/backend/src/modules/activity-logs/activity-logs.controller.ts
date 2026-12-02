import {
  Controller,
  Get,
  Param,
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
import { ActivityLogsService } from './activity-logs.service';
import { QueryActivityLogDto } from './dto/query-activity-log.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Activity Logs')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('activity-logs')
export class ActivityLogsController {
  constructor(private readonly activityLogsService: ActivityLogsService) {}

  @Get()
  @ApiOperation({ summary: 'Lấy nhật ký hoạt động hệ thống (theo quyền hạn người dùng)' })
  @ApiResponse({ status: 200, description: 'Lấy nhật ký hoạt động thành công' })
  async findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: QueryActivityLogDto,
  ) {
    return this.activityLogsService.findAll(user, query);
  }

  @Get('project/:projectId')
  @ApiOperation({ summary: 'Lấy nhật ký hoạt động theo dự án' })
  @ApiResponse({ status: 200, description: 'Lấy nhật ký hoạt động của dự án thành công' })
  async findByProject(
    @Param('projectId', ParseIntPipe) projectId: number,
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: QueryActivityLogDto,
  ) {
    return this.activityLogsService.findByProject(projectId, user, query);
  }
}
