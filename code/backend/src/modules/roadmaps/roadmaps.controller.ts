import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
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
import { RoadmapsService } from './roadmaps.service';
import { Roadmap } from './entities/roadmap.entity';
import { CreateRoadmapDto } from './dto/create-roadmap.dto';
import { UpdateRoadmapDto } from './dto/update-roadmap.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/constants/system.constant';

@ApiTags('Roadmaps')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class RoadmapsController {
  constructor(private readonly roadmapsService: RoadmapsService) {}

  @Get('projects/:projectId/roadmaps')
  @Roles(UserRole.ADMIN, UserRole.PM, UserRole.MEMBER)
  @ApiOperation({ summary: 'Lấy danh sách các giai đoạn lộ trình của dự án' })
  @ApiResponse({ status: 200, description: 'Danh sách lộ trình trả về thành công' })
  @ApiResponse({ status: 403, description: 'Không có quyền truy cập vào dự án' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy dự án' })
  async findByProject(
    @Param('projectId', ParseIntPipe) projectId: number,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<Roadmap[]> {
    return this.roadmapsService.findByProject(projectId, currentUser);
  }

  @Post('projects/:projectId/roadmaps')
  @Roles(UserRole.ADMIN, UserRole.PM)
  @ApiOperation({ summary: 'Tạo mới một giai đoạn trong lộ trình dự án (PM hoặc Admin)' })
  @ApiResponse({ status: 201, description: 'Tạo giai đoạn lộ trình thành công' })
  @ApiResponse({ status: 400, description: 'Dữ liệu đầu vào không hợp lệ' })
  @ApiResponse({ status: 403, description: 'Chỉ Quản lý dự án hoặc Admin mới có quyền tạo lộ trình' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy dự án' })
  async create(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Body() dto: CreateRoadmapDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<Roadmap> {
    return this.roadmapsService.create(projectId, dto, currentUser);
  }

  @Patch('roadmaps/:id')
  @Roles(UserRole.ADMIN, UserRole.PM)
  @ApiOperation({ summary: 'Cập nhật thông tin giai đoạn lộ trình (PM hoặc Admin)' })
  @ApiResponse({ status: 200, description: 'Cập nhật giai đoạn lộ trình thành công' })
  @ApiResponse({ status: 400, description: 'Dữ liệu cập nhật không hợp lệ' })
  @ApiResponse({ status: 403, description: 'Chỉ Quản lý dự án hoặc Admin mới có quyền cập nhật' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy giai đoạn lộ trình' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateRoadmapDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<Roadmap> {
    return this.roadmapsService.update(id, dto, currentUser);
  }

  @Delete('roadmaps/:id')
  @Roles(UserRole.ADMIN, UserRole.PM)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Xóa giai đoạn lộ trình (PM hoặc Admin)' })
  @ApiResponse({ status: 204, description: 'Xóa giai đoạn thành công' })
  @ApiResponse({ status: 403, description: 'Chỉ Quản lý dự án hoặc Admin mới có quyền xóa' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy giai đoạn lộ trình' })
  async remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<void> {
    return this.roadmapsService.remove(id, currentUser);
  }
}
