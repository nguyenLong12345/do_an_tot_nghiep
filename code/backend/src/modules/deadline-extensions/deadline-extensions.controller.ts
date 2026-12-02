import {
  Controller,
  Get,
  Post,
  Patch,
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
import { DeadlineExtensionsService } from './deadline-extensions.service';
import { DeadlineExtension } from './entities/deadline-extension.entity';
import { CreateDeadlineExtensionDto } from './dto/create-deadline-extension.dto';
import { ReviewDeadlineExtensionDto } from './dto/review-deadline-extension.dto';
import { QueryDeadlineExtensionDto } from './dto/query-deadline-extension.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/constants/system.constant';

@ApiTags('Deadline Extensions')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class DeadlineExtensionsController {
  constructor(
    private readonly extensionsService: DeadlineExtensionsService,
  ) {}

  @Post('tasks/:taskId/deadline-extensions')
  @Roles(UserRole.ADMIN, UserRole.PM, UserRole.MEMBER)
  @ApiOperation({ summary: 'Gửi yêu cầu xin gia hạn deadline (Người được giao việc)' })
  @ApiResponse({ status: 201, description: 'Tạo yêu cầu gia hạn thành công' })
  @ApiResponse({ status: 400, description: 'Dữ liệu đầu vào hoặc ngày đề xuất không hợp lệ' })
  @ApiResponse({ status: 403, description: 'Chỉ người được giao việc mới có quyền xin gia hạn' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy công việc' })
  async create(
    @Param('taskId', ParseIntPipe) taskId: number,
    @Body() dto: CreateDeadlineExtensionDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<DeadlineExtension> {
    return this.extensionsService.create(taskId, dto, currentUser);
  }

  @Patch('deadline-extensions/:id/review')
  @Roles(UserRole.ADMIN, UserRole.PM, UserRole.MEMBER)
  @ApiOperation({
    summary:
      'Duyệt hoặc từ chối yêu cầu gia hạn deadline (Admin, Quản lý chính hoặc Quản lý phụ LEAD)',
  })
  @ApiResponse({ status: 200, description: 'Xét duyệt yêu cầu gia hạn thành công' })
  @ApiResponse({ status: 400, description: 'Yêu cầu này đã được xử lý trước đó' })
  @ApiResponse({ status: 403, description: 'Không có quyền xét duyệt đơn dự án này' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy yêu cầu gia hạn' })
  async review(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReviewDeadlineExtensionDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<DeadlineExtension> {
    return this.extensionsService.review(id, dto, currentUser);
  }

  @Get('projects/:projectId/deadline-extensions')
  @Roles(UserRole.ADMIN, UserRole.PM, UserRole.MEMBER)
  @ApiOperation({ summary: 'Lấy danh sách các yêu cầu gia hạn trong dự án' })
  @ApiResponse({ status: 200, description: 'Danh sách yêu cầu gia hạn trả về thành công' })
  @ApiResponse({ status: 403, description: 'Không có quyền truy cập dự án' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy dự án' })
  async findByProject(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Query() query: QueryDeadlineExtensionDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<DeadlineExtension[]> {
    return this.extensionsService.findByProject(projectId, query, currentUser);
  }

  @Get('tasks/:taskId/deadline-extensions')
  @Roles(UserRole.ADMIN, UserRole.PM, UserRole.MEMBER)
  @ApiOperation({ summary: 'Lấy lịch sử các yêu cầu gia hạn của một công việc' })
  @ApiResponse({ status: 200, description: 'Lịch sử gia hạn trả về thành công' })
  @ApiResponse({ status: 403, description: 'Không có quyền xem công việc này' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy công việc' })
  async findByTask(
    @Param('taskId', ParseIntPipe) taskId: number,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<DeadlineExtension[]> {
    return this.extensionsService.findByTask(taskId, currentUser);
  }

  @Get('my/deadline-extensions')
  @Roles(UserRole.ADMIN, UserRole.PM, UserRole.MEMBER)
  @ApiOperation({ summary: 'Lấy danh sách các yêu cầu gia hạn do chính mình gửi' })
  @ApiResponse({ status: 200, description: 'Danh sách yêu cầu cá nhân trả về thành công' })
  async findMyExtensions(
    @Query() query: QueryDeadlineExtensionDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<DeadlineExtension[]> {
    return this.extensionsService.findMyExtensions(query, currentUser);
  }

  @Get('deadline-extensions')
  @Roles(UserRole.ADMIN, UserRole.PM, UserRole.MEMBER)
  @ApiOperation({
    summary:
      'Lấy danh sách các yêu cầu gia hạn theo phạm vi quyền hạn (toàn hệ thống hoặc các dự án phụ trách)',
  })
  @ApiResponse({
    status: 200,
    description: 'Danh sách yêu cầu gia hạn trả về thành công',
  })
  async findAll(
    @Query() query: QueryDeadlineExtensionDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<DeadlineExtension[]> {
    return this.extensionsService.findAll(query, currentUser);
  }
}
