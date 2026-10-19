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
import { TaskCommentsService } from './task-comments.service';
import { TaskComment } from './entities/task-comment.entity';
import { CreateTaskCommentDto } from './dto/create-task-comment.dto';
import { UpdateTaskCommentDto } from './dto/update-task-comment.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/constants/system.constant';

@ApiTags('Comments')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class TaskCommentsController {
  constructor(private readonly commentsService: TaskCommentsService) {}

  @Get('tasks/:taskId/comments')
  @Roles(UserRole.ADMIN, UserRole.PM, UserRole.MEMBER)
  @ApiOperation({ summary: 'Lấy danh sách bình luận của một công việc' })
  @ApiResponse({ status: 200, description: 'Danh sách bình luận trả về thành công' })
  @ApiResponse({ status: 403, description: 'Không có quyền truy cập công việc trong dự án này' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy công việc' })
  async findByTask(
    @Param('taskId', ParseIntPipe) taskId: number,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<TaskComment[]> {
    return this.commentsService.findByTask(taskId, currentUser);
  }

  @Post('tasks/:taskId/comments')
  @Roles(UserRole.ADMIN, UserRole.PM, UserRole.MEMBER)
  @ApiOperation({ summary: 'Thêm bình luận mới vào công việc' })
  @ApiResponse({ status: 201, description: 'Tạo bình luận thành công' })
  @ApiResponse({ status: 400, description: 'Dữ liệu đầu vào không hợp lệ' })
  @ApiResponse({ status: 403, description: 'Không có quyền bình luận trong công việc này' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy công việc' })
  async create(
    @Param('taskId', ParseIntPipe) taskId: number,
    @Body() dto: CreateTaskCommentDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<TaskComment> {
    return this.commentsService.create(taskId, dto, currentUser);
  }

  @Patch('comments/:id')
  @Roles(UserRole.ADMIN, UserRole.PM, UserRole.MEMBER)
  @ApiOperation({ summary: 'Chỉnh sửa nội dung bình luận (Chỉ tác giả bình luận)' })
  @ApiResponse({ status: 200, description: 'Cập nhật bình luận thành công' })
  @ApiResponse({ status: 400, description: 'Dữ liệu đầu vào không hợp lệ' })
  @ApiResponse({ status: 403, description: 'Chỉ chính tác giả mới có quyền sửa bình luận' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy bình luận' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateTaskCommentDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<TaskComment> {
    return this.commentsService.update(id, dto, currentUser);
  }

  @Delete('comments/:id')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.ADMIN, UserRole.PM, UserRole.MEMBER)
  @ApiOperation({ summary: 'Xóa bình luận (Tác giả bình luận, Quản lý chính của dự án, hoặc Quản trị viên)' })
  @ApiResponse({ status: 200, description: 'Xóa bình luận thành công' })
  @ApiResponse({ status: 403, description: 'Không có quyền xóa bình luận này' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy bình luận' })
  async delete(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<{ success: boolean; message: string }> {
    return this.commentsService.delete(id, currentUser);
  }
}
