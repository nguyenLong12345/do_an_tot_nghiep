import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TaskComment } from './entities/task-comment.entity';
import { Task } from '../tasks/entities/task.entity';
import { ProjectMember } from '../project-members/entities/project-member.entity';
import { EventsGateway } from '../events/events.gateway';
import { CreateTaskCommentDto } from './dto/create-task-comment.dto';
import { UpdateTaskCommentDto } from './dto/update-task-comment.dto';
import {
  ActivityAction,
  ActivityEntityType,
  NotificationType,
  ReferenceType,
  UserRole,
} from '../../common/constants/system.constant';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { NotificationsService } from '../notifications/notifications.service';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';

@Injectable()
export class TaskCommentsService {
  constructor(
    @InjectRepository(TaskComment)
    private readonly commentRepository: Repository<TaskComment>,
    @InjectRepository(Task)
    private readonly taskRepository: Repository<Task>,
    @InjectRepository(ProjectMember)
    private readonly memberRepository: Repository<ProjectMember>,
    private readonly eventsGateway: EventsGateway,
    private readonly notificationsService: NotificationsService,
    private readonly activityLogsService: ActivityLogsService,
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

    // Ghi vết audit log
    await this.activityLogsService.log({
      userId: currentUser.id,
      projectId: task.projectId,
      action: ActivityAction.CREATE,
      entityType: ActivityEntityType.COMMENT,
      entityId: fullComment.id,
      details: `Bình luận trong công việc "${task.title}"`,
    });

    // Nếu là phản hồi một bình luận cụ thể (Reply comment)
    let parentCommentUserId: number | null = null;
    if (dto.parentId) {
      const parentComment = await this.commentRepository.findOne({
        where: { id: dto.parentId },
      });
      if (parentComment) {
        parentCommentUserId = parentComment.userId;
        if (parentComment.userId !== currentUser.id) {
          await this.notificationsService.create({
            userId: parentComment.userId,
            title: 'Phản hồi bình luận',
            content: `${currentUser.fullName} đã trả lời bình luận của bạn trong công việc "${task.title}"`,
            type: NotificationType.COMMENT_REPLIED,
            referenceType: ReferenceType.TASK,
            referenceId: task.id,
            projectId: task.projectId,
          });
        }
      }
    }

    // Thông báo cho người được phân công (assignee) nếu không phải người comment và chưa nhận phản hồi
    if (
      task.assigneeId &&
      task.assigneeId !== currentUser.id &&
      task.assigneeId !== parentCommentUserId
    ) {
      await this.notificationsService.create({
        userId: task.assigneeId,
        title: 'Bình luận mới trong công việc',
        content: `${currentUser.fullName} đã bình luận vào công việc "${task.title}"`,
        type: NotificationType.COMMENT_ADDED,
        referenceType: ReferenceType.TASK,
        referenceId: task.id,
        projectId: task.projectId,
      });
    }

    // Thông báo cho PM nếu PM không phải người comment, không phải assignee và chưa nhận phản hồi
    if (
      task.project?.managerId &&
      task.project.managerId !== currentUser.id &&
      task.project.managerId !== task.assigneeId &&
      task.project.managerId !== parentCommentUserId
    ) {
      await this.notificationsService.create({
        userId: task.project.managerId,
        title: 'Bình luận mới trong công việc',
        content: `${currentUser.fullName} đã bình luận vào công việc "${task.title}"`,
        type: NotificationType.COMMENT_ADDED,
        referenceType: ReferenceType.TASK,
        referenceId: task.id,
        projectId: task.projectId,
      });
    }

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
    const taskTitle = comment.task?.title || '';
    const projectId = comment.task?.projectId;

    await this.commentRepository.remove(comment);

    // Ghi vết audit log
    await this.activityLogsService.log({
      userId: currentUser.id,
      projectId,
      action: ActivityAction.DELETE,
      entityType: ActivityEntityType.COMMENT,
      entityId: id,
      details: `Xóa bình luận trong công việc "${taskTitle}"`,
    });

    // Phát tín hiệu Socket.IO realtime
    this.eventsGateway.emitToTask(taskId, 'comment:deleted', { id, taskId });

    return {
      success: true,
      message: 'Xóa bình luận thành công',
    };
  }
}
