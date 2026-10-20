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
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { MilestonesService, MilestoneWithProgress } from './milestones.service';
import { Milestone } from './entities/milestone.entity';
import { CreateMilestoneDto } from './dto/create-milestone.dto';
import { UpdateMilestoneDto } from './dto/update-milestone.dto';
import { QueryMilestoneDto } from './dto/query-milestone.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/constants/system.constant';

@ApiTags('Milestones')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class MilestonesController {
  constructor(private readonly milestonesService: MilestonesService) {}

  @Get('projects/:projectId/milestones')
  @Roles(UserRole.ADMIN, UserRole.PM, UserRole.MEMBER)
  @ApiOperation({ summary: 'Lấy danh sách các cột mốc bàn giao của dự án kèm tiến độ task' })
  @ApiResponse({ status: 200, description: 'Danh sách cột mốc trả về thành công' })
  @ApiResponse({ status: 403, description: 'Không có quyền truy cập vào dự án' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy dự án' })
  async findByProject(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Query() query: QueryMilestoneDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<MilestoneWithProgress[]> {
    return this.milestonesService.findByProject(projectId, query, currentUser);
  }

  @Post('projects/:projectId/milestones')
  @Roles(UserRole.ADMIN, UserRole.PM)
  @ApiOperation({ summary: 'Tạo mới một cột mốc bàn giao trong dự án (PM hoặc Admin)' })
  @ApiResponse({ status: 201, description: 'Tạo cột mốc thành công' })
  @ApiResponse({ status: 400, description: 'Dữ liệu đầu vào không hợp lệ' })
  @ApiResponse({ status: 403, description: 'Chỉ Quản lý dự án hoặc Admin mới có quyền tạo cột mốc' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy dự án' })
  async create(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Body() dto: CreateMilestoneDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<Milestone> {
    return this.milestonesService.create(projectId, dto, currentUser);
  }

  @Patch('milestones/:id')
  @Roles(UserRole.ADMIN, UserRole.PM)
  @ApiOperation({ summary: 'Cập nhật thông tin hoặc trạng thái cột mốc (PM hoặc Admin)' })
  @ApiResponse({ status: 200, description: 'Cập nhật cột mốc thành công' })
  @ApiResponse({ status: 400, description: 'Dữ liệu cập nhật không hợp lệ' })
  @ApiResponse({ status: 403, description: 'Chỉ Quản lý dự án hoặc Admin mới có quyền cập nhật' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy cột mốc' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMilestoneDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<Milestone> {
    return this.milestonesService.update(id, dto, currentUser);
  }

  @Delete('milestones/:id')
  @Roles(UserRole.ADMIN, UserRole.PM)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Xóa cột mốc bàn giao (PM hoặc Admin)' })
  @ApiResponse({ status: 204, description: 'Xóa cột mốc thành công' })
  @ApiResponse({ status: 403, description: 'Chỉ Quản lý dự án hoặc Admin mới có quyền xóa' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy cột mốc' })
  async remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<void> {
    return this.milestonesService.remove(id, currentUser);
  }
}
