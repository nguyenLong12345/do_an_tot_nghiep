import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TaskComment } from './entities/task-comment.entity';
import { Task } from '../tasks/entities/task.entity';
import { ProjectMember } from '../project-members/entities/project-member.entity';
import { EventsGateway } from '../events/events.gateway';
import { CreateTaskCommentDto } from './dto/create-task-comment.dto';
import { UpdateTaskCommentDto } from './dto/update-task-comment.dto';
import { UserRole } from '../../common/constants/system.constant';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

@Injectable()
export class TaskCommentsService {
  private readonly logger = new Logger(TaskCommentsService.name);

  constructor(
    @InjectRepository(TaskComment)
    private readonly commentRepository: Repository<TaskComment>,
    @InjectRepository(Task)
    private readonly taskRepository: Repository<Task>,
    @InjectRepository(ProjectMember)
    private readonly memberRepository: Repository<ProjectMember>,
    private readonly eventsGateway: EventsGateway,
  ) {}

  /**
   * Kiểm tra quyền truy cập vào Task / Dự án
   */
  private async checkTaskAccess(
    taskId: number,
    currentUser: AuthenticatedUser,
  ): Promise<Task> {
    const task = await this.taskRepository.findOne({
      where: { id: taskId },
      relations: { project: true },
    });

    if (!task) {
      throw new NotFoundException(`Không tìm thấy công việc có mã ID #${taskId}`);
    }

    if (currentUser.role !== UserRole.ADMIN) {
      const isManager = task.project?.managerId === currentUser.id;
      const isMember = await this.memberRepository.findOne({
        where: { projectId: task.projectId, userId: currentUser.id },
      });

      if (!isManager && !isMember) {
        throw new ForbiddenException(
          'Bạn không có quyền truy cập vào công việc trong dự án này',
        );
      }
    }

    return task;
  }

  /**
   * Lấy danh sách bình luận của một Task
   */
  async findByTask(
    taskId: number,
    currentUser: AuthenticatedUser,
  ): Promise<TaskComment[]> {
    await this.checkTaskAccess(taskId, currentUser);

    return this.commentRepository.find({
      where: { taskId },
      relations: {
        user: true,
        parent: { user: true },
      },
      order: { createdAt: 'ASC' },
      select: {
        id: true,
        taskId: true,
        userId: true,
        parentId: true,
        content: true,
        createdAt: true,
        updatedAt: true,
        user: {
          id: true,
          email: true,
          fullName: true,
          avatarUrl: true,
          role: true,
        },
        parent: {
          id: true,
          content: true,
          createdAt: true,
          user: {
            id: true,
            fullName: true,
            avatarUrl: true,
            role: true,
          },
        },
      },
    });
  }

  /**
   * Tạo bình luận mới cho Task
   */
  async create(
    taskId: number,
    dto: CreateTaskCommentDto,
    currentUser: AuthenticatedUser,
  ): Promise<TaskComment> {
    const task = await this.checkTaskAccess(taskId, currentUser);

    if (dto.parentId) {
      const parentComment = await this.commentRepository.findOne({
        where: { id: dto.parentId },
      });
      if (!parentComment || parentComment.taskId !== taskId) {
        throw new BadRequestException(
          'Bình luận được trả lời không tồn tại trong công việc này',
        );
      }
    }

    const comment = this.commentRepository.create({
      taskId,
      userId: currentUser.id,
      parentId: dto.parentId || null,
      content: dto.content.trim(),
    });

    const saved = await this.commentRepository.save(comment);

    const fullComment = await this.commentRepository.findOne({
      where: { id: saved.id },
      relations: {
        user: true,
        parent: { user: true },
      },
      select: {
        id: true,
        taskId: true,
        userId: true,
        parentId: true,
        content: true,
        createdAt: true,
        updatedAt: true,
        user: {
          id: true,
          email: true,
          fullName: true,
          avatarUrl: true,
          role: true,
        },
        parent: {
          id: true,
          content: true,
          createdAt: true,
          user: {
            id: true,
            fullName: true,
            avatarUrl: true,
            role: true,
          },
        },
      },
    });

    if (!fullComment) {
      throw new NotFoundException('Không thể tải bình luận vừa tạo');
    }

    // Phát tín hiệu Socket.IO realtime
    this.eventsGateway.emitToTask(taskId, 'comment:created', fullComment);
    if (task.projectId) {
      this.eventsGateway.emitToProject(task.projectId, 'comment:created', fullComment);
    }

    this.logger.log(`Bình luận mới #${fullComment.id} được tạo trong Task #${taskId} bởi User #${currentUser.id}`);
    return fullComment;
  }

  /**
   * Cập nhật nội dung bình luận (Chỉ tác giả bình luận)
   */
  async update(
    id: number,
    dto: UpdateTaskCommentDto,
    currentUser: AuthenticatedUser,
  ): Promise<TaskComment> {
    const comment = await this.commentRepository.findOne({
      where: { id },
      relations: { user: true, task: true },
    });

    if (!comment) {
      throw new NotFoundException(`Không tìm thấy bình luận có mã ID #${id}`);
    }

    // Tác giả mới có quyền chỉnh sửa bình luận của chính mình
    if (comment.userId !== currentUser.id) {
      throw new ForbiddenException(
        'Bạn chỉ có quyền chỉnh sửa bình luận do chính mình viết',
      );
    }

    comment.content = dto.content.trim();
    await this.commentRepository.save(comment);

    const updatedComment = await this.commentRepository.findOne({
      where: { id },
      relations: {
        user: true,
        parent: { user: true },
      },
      select: {
        id: true,
        taskId: true,
        userId: true,
        parentId: true,
        content: true,
        createdAt: true,
        updatedAt: true,
        user: {
          id: true,
          email: true,
          fullName: true,
          avatarUrl: true,
          role: true,
        },
        parent: {
          id: true,
          content: true,
          createdAt: true,
          user: {
            id: true,
            fullName: true,
            avatarUrl: true,
            role: true,
          },
        },
      },
    });

    if (!updatedComment) {
      throw new NotFoundException('Không thể tải bình luận sau khi cập nhật');
    }

    // Phát tín hiệu Socket.IO realtime
    this.eventsGateway.emitToTask(comment.taskId, 'comment:updated', updatedComment);

    return updatedComment;
  }

  /**
   * Xóa bình luận (Tác giả bình luận, Quản lý chính của dự án, hoặc Quản trị viên)
   */
  async delete(
    id: number,
    currentUser: AuthenticatedUser,
  ): Promise<{ success: boolean; message: string }> {
    const comment = await this.commentRepository.findOne({
      where: { id },
      relations: {
        task: { project: true },
      },
    });

    if (!comment) {
      throw new NotFoundException(`Không tìm thấy bình luận có mã ID #${id}`);
    }

    const isAuthor = comment.userId === currentUser.id;
    const isAdmin = currentUser.role === UserRole.ADMIN;
    const isProjectManager = comment.task?.project?.managerId === currentUser.id;

    if (!isAuthor && !isAdmin && !isProjectManager) {
      throw new ForbiddenException(
        'Bạn không có quyền xóa bình luận này',
      );
    }

    const taskId = comment.taskId;
    await this.commentRepository.remove(comment);

    // Phát tín hiệu Socket.IO realtime
    this.eventsGateway.emitToTask(taskId, 'comment:deleted', { id, taskId });

    return {
      success: true,
      message: 'Xóa bình luận thành công',
    };
  }
}
