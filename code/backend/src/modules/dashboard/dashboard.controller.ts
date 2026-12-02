import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { DashboardOverviewResponseDto } from './dto/dashboard-overview.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/constants/system.constant';

@ApiTags('Dashboard')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('overview')
  @Roles(UserRole.ADMIN, UserRole.PM, UserRole.MEMBER)
  @ApiOperation({
    summary:
      'Lấy dữ liệu tổng quan bảng điều khiển phân quyền theo vai trò (Admin, PM, Member)',
  })
  @ApiResponse({
    status: 200,
    description: 'Dữ liệu bảng điều khiển trả về thành công',
    type: DashboardOverviewResponseDto,
  })
  async getOverview(
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<DashboardOverviewResponseDto> {
    return this.dashboardService.getOverview(currentUser);
  }
}

