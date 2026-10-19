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
import { ProjectsService, PaginatedResult } from './projects.service';
import { Project } from './entities/project.entity';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { QueryProjectDto } from './dto/query-project.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import {
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/constants/system.constant';

@ApiTags('Projects')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.PM, UserRole.MEMBER)
  @ApiOperation({
    summary:
      'Lấy danh sách dự án (Admin xem hết, PM xem dự án quản lý/tham gia, Member xem dự án tham gia)',
  })
  @ApiResponse({ status: 200, description: 'Danh sách dự án trả về thành công' })
  async findAll(
    @Query() query: QueryProjectDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<PaginatedResult<Project>> {
    return this.projectsService.findAll(query, currentUser);
  }

  @Post()
  @Roles(UserRole.ADMIN, UserRole.PM)
  @ApiOperation({ summary: 'Tạo mới dự án (Chỉ dành cho Admin và PM)' })
  @ApiResponse({ status: 201, description: 'Tạo dự án thành công' })
  @ApiResponse({ status: 409, description: 'Mã dự án đã tồn tại' })
  async create(
    @Body() createProjectDto: CreateProjectDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<Project> {
    return this.projectsService.create(createProjectDto, currentUser);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.PM, UserRole.MEMBER)
  @ApiOperation({ summary: 'Xem chi tiết thông tin dự án và danh sách thành viên' })
  @ApiResponse({ status: 200, description: 'Thông tin chi tiết dự án' })
  @ApiResponse({ status: 403, description: 'Không có quyền truy cập dự án này' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy dự án' })
  async findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<Project> {
    return this.projectsService.findOne(id, currentUser);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.PM)
  @ApiOperation({
    summary: 'Cập nhật thông tin dự án (Chỉ Admin hoặc PM quản lý dự án)',
  })
  @ApiResponse({ status: 200, description: 'Cập nhật dự án thành công' })
  @ApiResponse({ status: 403, description: 'Không có quyền sửa dự án' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy dự án' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateProjectDto: UpdateProjectDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<Project> {
    return this.projectsService.update(id, updateProjectDto, currentUser);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Xóa dự án (Chỉ dành cho Admin)' })
  @ApiResponse({ status: 204, description: 'Xóa dự án thành công' })
  @ApiResponse({ status: 403, description: 'Không có quyền xóa dự án' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy dự án' })
  async remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<void> {
    return this.projectsService.remove(id, currentUser);
  }
}
