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
import { TasksService } from './tasks.service';
import { Task } from './entities/task.entity';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { UpdateTaskStatusDto } from './dto/update-task-status.dto';
import { QueryTaskDto } from './dto/query-task.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/constants/system.constant';

@ApiTags('Tasks')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get('tasks')
  @Roles(UserRole.ADMIN, UserRole.PM, UserRole.MEMBER)
  @ApiOperation({
    summary:
      'Lấy danh sách công việc tập trung đa dự án (cho trang Task Management theo RBAC scoping)',
  })
  @ApiResponse({ status: 200, description: 'Danh sách công việc trả về thành công' })
  async findAll(
    @Query() query: QueryTaskDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<Task[]> {
    return this.tasksService.findAll(query, currentUser);
  }

  @Get('projects/:projectId/tasks')
  @Roles(UserRole.ADMIN, UserRole.PM, UserRole.MEMBER)
  @ApiOperation({
    summary: 'Lấy danh sách công việc của dự án (cho Kanban Board & Danh sách Task)',
  })
  @ApiResponse({ status: 200, description: 'Danh sách công việc trả về thành công' })
  @ApiResponse({ status: 403, description: 'Không có quyền truy cập dự án' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy dự án' })
  async findByProject(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Query() query: QueryTaskDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<Task[]> {
    return this.tasksService.findByProject(projectId, query, currentUser);
  }

  @Post('projects/:projectId/tasks')
  @Roles(UserRole.ADMIN, UserRole.PM)
  @ApiOperation({ summary: 'Tạo công việc mới trong dự án (Chỉ Admin hoặc PM quản lý dự án)' })
  @ApiResponse({ status: 201, description: 'Tạo công việc thành công' })
  @ApiResponse({ status: 400, description: 'Người được giao không thuộc dự án' })
  @ApiResponse({ status: 403, description: 'Không có quyền tạo công việc' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy dự án hoặc người dùng' })
  async create(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Body() createTaskDto: CreateTaskDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<Task> {
    return this.tasksService.create(projectId, createTaskDto, currentUser);
  }

  @Get('tasks/my-new-tasks')
  @Roles(UserRole.ADMIN, UserRole.PM, UserRole.MEMBER)
  @ApiOperation({
    summary:
      'Lấy danh sách các công việc mới được phân công mà người dùng chưa đọc/chưa xác nhận',
  })
  @ApiResponse({ status: 200, description: 'Danh sách công việc mới' })
  async getMyNewTasks(
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<Task[]> {
    return this.tasksService.findMyNewTasks(currentUser.id);
  }

  @Patch('tasks/my-new-tasks/acknowledge')
  @Roles(UserRole.ADMIN, UserRole.PM, UserRole.MEMBER)
  @ApiOperation({
    summary: 'Xác nhận đã xem danh sách công việc mới',
  })
  @ApiResponse({ status: 200, description: 'Xác nhận thành công' })
  async acknowledgeNewTasks(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Body('taskIds') taskIds?: number[],
  ): Promise<{ success: boolean; affected: number }> {
    return this.tasksService.acknowledgeNewTasks(currentUser.id, taskIds);
  }

  @Get('tasks/:id')
  @Roles(UserRole.ADMIN, UserRole.PM, UserRole.MEMBER)
  @ApiOperation({ summary: 'Xem chi tiết thông tin một công việc' })
  @ApiResponse({ status: 200, description: 'Chi tiết công việc trả về thành công' })
  @ApiResponse({ status: 403, description: 'Không có quyền xem công việc này' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy công việc' })
  async findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<Task> {
    return this.tasksService.findOne(id, currentUser);
  }

  @Patch('tasks/:id')
  @Roles(UserRole.ADMIN, UserRole.PM)
  @ApiOperation({ summary: 'Cập nhật nội dung công việc (Chỉ Admin hoặc PM quản lý dự án)' })
  @ApiResponse({ status: 200, description: 'Cập nhật công việc thành công' })
  @ApiResponse({ status: 403, description: 'Không có quyền sửa công việc' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy công việc' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateTaskDto: UpdateTaskDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<Task> {
    return this.tasksService.update(id, updateTaskDto, currentUser);
  }

  @Patch('tasks/:id/status')
  @Roles(UserRole.ADMIN, UserRole.PM, UserRole.MEMBER)
  @ApiOperation({
    summary:
      'Cập nhật trạng thái thẻ Kanban (TODO / IN_PROGRESS / DONE) - Dành cho Assignee, PM và Admin',
  })
  @ApiResponse({ status: 200, description: 'Cập nhật trạng thái thành công' })
  @ApiResponse({ status: 403, description: 'Không có quyền đổi trạng thái công việc này' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy công việc' })
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateStatusDto: UpdateTaskStatusDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<Task> {
    return this.tasksService.updateStatus(id, updateStatusDto, currentUser);
  }

  @Delete('tasks/:id')
  @Roles(UserRole.ADMIN, UserRole.PM)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Xóa công việc (Chỉ Admin hoặc PM quản lý dự án)' })
  @ApiResponse({ status: 204, description: 'Xóa công việc thành công' })
  @ApiResponse({ status: 403, description: 'Không có quyền xóa công việc' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy công việc' })
  async remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<void> {
    return this.tasksService.remove(id, currentUser);
  }
}
