import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ReportsService } from './reports.service';
import { QueryReportDto } from './dto/query-report.dto';
import {
  ReportSummaryDto,
  TaskDistributionDto,
  MemberPerformanceItemDto,
  ProjectProgressItemDto,
  CompletionTrendItemDto,
} from './dto/report-response.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/constants/system.constant';

@ApiTags('Reports')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.PM)
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('summary')
  @ApiOperation({
    summary: 'Báo cáo tổng hợp số liệu dự án, công việc và tỷ lệ hoàn thành',
  })
  @ApiResponse({
    status: 200,
    description: 'Dữ liệu tổng hợp báo cáo trả về thành công',
    type: ReportSummaryDto,
  })
  async getSummary(
    @Query() query: QueryReportDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<ReportSummaryDto> {
    return this.reportsService.getSummary(query, currentUser);
  }

  @Get('tasks-distribution')
  @ApiOperation({
    summary:
      'Phân bố công việc theo trạng thái, mức độ ưu tiên và danh sách quá hạn',
  })
  @ApiResponse({
    status: 200,
    description: 'Dữ liệu phân bố công việc trả về thành công',
    type: TaskDistributionDto,
  })
  async getTaskDistribution(
    @Query() query: QueryReportDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<TaskDistributionDto> {
    return this.reportsService.getTaskDistribution(query, currentUser);
  }

  @Get('completion-trend')
  @ApiOperation({
    summary: 'Xu hướng hoàn thành công việc theo chu kỳ thời gian',
  })
  @ApiResponse({
    status: 200,
    description: 'Dữ liệu xu hướng hoàn thành công việc trả về thành công',
    type: [CompletionTrendItemDto],
  })
  async getCompletionTrend(
    @Query() query: QueryReportDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<CompletionTrendItemDto[]> {
    return this.reportsService.getCompletionTrend(query, currentUser);
  }

  @Get('member-performance')
  @ApiOperation({
    summary: 'Báo cáo khối lượng công việc và hiệu suất theo từng nhân sự',
  })
  @ApiResponse({
    status: 200,
    description: 'Dữ liệu hiệu suất nhân sự trả về thành công',
    type: [MemberPerformanceItemDto],
  })
  async getMemberPerformance(
    @Query() query: QueryReportDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<MemberPerformanceItemDto[]> {
    return this.reportsService.getMemberPerformance(query, currentUser);
  }

  @Get('project-progress')
  @ApiOperation({
    summary: 'Báo cáo tiến độ và số lượng việc theo từng dự án',
  })
  @ApiResponse({
    status: 200,
    description: 'Dữ liệu tiến độ dự án trả về thành công',
    type: [ProjectProgressItemDto],
  })
  async getProjectProgress(
    @Query() query: QueryReportDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<ProjectProgressItemDto[]> {
    return this.reportsService.getProjectProgress(query, currentUser);
  }
}
