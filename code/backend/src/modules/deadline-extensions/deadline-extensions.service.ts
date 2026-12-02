import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { DeadlineExtension } from './entities/deadline-extension.entity';
import { Task } from '../tasks/entities/task.entity';
import { Project } from '../projects/entities/project.entity';
import { ProjectMember } from '../project-members/entities/project-member.entity';
import { EventsGateway } from '../events/events.gateway';
import { CreateDeadlineExtensionDto } from './dto/create-deadline-extension.dto';
import { ReviewDeadlineExtensionDto } from './dto/review-deadline-extension.dto';
import { QueryDeadlineExtensionDto } from './dto/query-deadline-extension.dto';
import {
  ActivityAction,
  ActivityEntityType,
  ExtensionStatus,
  NotificationType,
  ProjectMemberRole,
  ReferenceType,
  TaskStatus,
  UserRole,
  UserStatus,
} from '../../common/constants/system.constant';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { NotificationsService } from '../notifications/notifications.service';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';
import { User } from '../users/entities/user.entity';
import { compareDateStrings } from '../../common/utils/date.util';

@Injectable()
export class DeadlineExtensionsService {
  constructor(
    @InjectRepository(DeadlineExtension)
    private readonly extensionRepository: Repository<DeadlineExtension>,
    @InjectRepository(Task)
    private readonly taskRepository: Repository<Task>,
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
    @InjectRepository(ProjectMember)
    private readonly memberRepository: Repository<ProjectMember>,
    private readonly dataSource: DataSource,
    private readonly eventsGateway: EventsGateway,
    private readonly notificationsService: NotificationsService,
    private readonly activityLogsService: ActivityLogsService,
  ) {}

  /**
   * Thành viên (Assignee) gửi yêu cầu xin gia hạn deadline
   */
  async create(
    taskId: number,
    dto: CreateDeadlineExtensionDto,
    currentUser: AuthenticatedUser,
  ): Promise<DeadlineExtension> {
    const task = await this.taskRepository.findOne({
      where: { id: taskId },
      relations: { project: true, assignees: true, assignee: true },
    });

    if (!task) {
      throw new NotFoundException(`Không tìm thấy công việc có mã ID #${taskId}`);
    }

    if (task.status === TaskStatus.DONE) {
      throw new BadRequestException('Không thể xin gia hạn cho công việc đã hoàn thành');
    }

    if (!task.dueDate) {
      throw new BadRequestException('Công việc này chưa được thiết lập hạn chót ban đầu');
    }

    // Nghiệp vụ: Admin, PM quản lý dự án, và Trưởng nhóm (LEAD) có quyền tự sửa task nên không được xin gia hạn
    const isProjectManager = task.project?.managerId === currentUser.id;
    const member = await this.memberRepository.findOne({
      where: { projectId: task.projectId, userId: currentUser.id },
    });
    const isLead = member?.roleInProject === ProjectMemberRole.LEAD;

    if (currentUser.role === UserRole.ADMIN || isProjectManager || isLead) {
      throw new BadRequestException(
        'Bạn có quyền Quản trị / Quản lý / Trưởng nhóm (LEAD) để tự điều chỉnh thời hạn công việc, không cần tạo đơn xin gia hạn',
      );
    }

    // Kiểm tra quyền: Phải là Assignee được giao task
    const isAssignee =
      task.assigneeId === currentUser.id ||
      (task.assignees && task.assignees.some((u) => u.id === currentUser.id));

    if (!isAssignee) {
      throw new ForbiddenException(
        'Bạn chỉ có quyền gửi yêu cầu gia hạn cho công việc được phân công cho mình',
      );
    }

    // Kiểm tra ngày đề xuất phải sau ngày hạn hiện tại
    if (compareDateStrings(dto.proposedDueDate, task.dueDate) <= 0) {
      throw new BadRequestException(
        `Ngày đề xuất mới (${dto.proposedDueDate}) phải sau ngày hạn chót hiện tại (${task.dueDate})`,
      );
    }

    // Kiểm tra không có đơn PENDING nào khác đang chờ duyệt
    const existingPending = await this.extensionRepository.findOne({
      where: { taskId, status: ExtensionStatus.PENDING },
    });

    if (existingPending) {
      throw new BadRequestException(
        'Công việc này đang có một yêu cầu gia hạn chờ Quản lý phê duyệt. Vui lòng chờ kết quả.',
      );
    }

    const extension = this.extensionRepository.create({
      taskId,
      requesterId: currentUser.id,
      currentDueDate: task.dueDate,
      proposedDueDate: dto.proposedDueDate,
      reason: dto.reason.trim(),
      status: ExtensionStatus.PENDING,
    });

    const saved = await this.extensionRepository.save(extension);

    const fullExtension = await this.extensionRepository.findOne({
      where: { id: saved.id },
      relations: {
        requester: true,
        task: { project: true },
      },
    });

    if (!fullExtension) {
      throw new NotFoundException('Không thể tải bản ghi gia hạn vừa tạo');
    }

    // Phát sự kiện realtime Socket.IO
    this.eventsGateway.emitToTask(taskId, 'deadline:requested', fullExtension);
    if (task.projectId) {
      this.eventsGateway.emitToProject(task.projectId, 'deadline:requested', fullExtension);
    }
    if (task.project?.managerId) {
      this.eventsGateway.emitToUser(task.project.managerId, 'deadline:requested', fullExtension);
    }

    // Ghi vết audit log
    await this.activityLogsService.log({
      userId: currentUser.id,
      projectId: task.projectId,
      action: ActivityAction.CREATE,
      entityType: ActivityEntityType.EXTENSION,
      entityId: fullExtension.id,
      details: `Gửi đơn xin gia hạn công việc "${task.title}" sang ngày ${fullExtension.proposedDueDate}`,
    });

    // Gửi thông báo cho PM quản lý dự án (Quản lý chính)
    if (task.project?.managerId && task.project.managerId !== currentUser.id) {
      await this.notificationsService.create({
        userId: task.project.managerId,
        title: 'Yêu cầu gia hạn hạn chót',
        content: `${currentUser.fullName} đã gửi đơn xin gia hạn công việc "${task.title}"`,
        type: NotificationType.DEADLINE_REQUEST,
        referenceType: ReferenceType.EXTENSION,
        referenceId: fullExtension.id,
        projectId: task.projectId,
      });
    }

    // Gửi thông báo và phát realtime cho các Quản lý phụ (LEAD trong dự án)
    const projectLeads = await this.memberRepository.find({
      where: {
        projectId: task.projectId,
        roleInProject: ProjectMemberRole.LEAD,
      },
    });

    for (const lead of projectLeads) {
      if (
        lead.userId !== currentUser.id &&
        lead.userId !== task.project?.managerId
      ) {
        this.eventsGateway.emitToUser(
          lead.userId,
          'deadline:requested',
          fullExtension,
        );
        await this.notificationsService.create({
          userId: lead.userId,
          title: 'Yêu cầu gia hạn hạn chót',
          content: `${currentUser.fullName} đã gửi đơn xin gia hạn công việc "${task.title}"`,
          type: NotificationType.DEADLINE_REQUEST,
          referenceType: ReferenceType.EXTENSION,
          referenceId: fullExtension.id,
          projectId: task.projectId,
        });
      }
    }

    // Gửi thông báo và phát realtime cho toàn bộ Admin (Ban quản trị toàn quyền)
    const activeAdmins = await this.dataSource.getRepository(User).find({
      where: { role: UserRole.ADMIN, status: UserStatus.ACTIVE },
      select: { id: true },
    });

    for (const admin of activeAdmins) {
      if (
        admin.id !== currentUser.id &&
        admin.id !== task.project?.managerId
      ) {
        this.eventsGateway.emitToUser(
          admin.id,
          'deadline:requested',
          fullExtension,
        );
        await this.notificationsService.create({
          userId: admin.id,
          title: 'Yêu cầu gia hạn hạn chót',
          content: `${currentUser.fullName} đã gửi đơn xin gia hạn công việc "${task.title}" trong dự án ${task.project?.name}`,
          type: NotificationType.DEADLINE_REQUEST,
          referenceType: ReferenceType.EXTENSION,
          referenceId: fullExtension.id,
          projectId: task.projectId,
        });
      }
    }

    return fullExtension;
  }

  /**
   * Quản lý dự án (Quản lý chính, Quản lý phụ LEAD) hoặc Admin duyệt / từ chối yêu cầu gia hạn (Transaction)
   */
  async review(
    id: number,
    dto: ReviewDeadlineExtensionDto,
    currentUser: AuthenticatedUser,
  ): Promise<DeadlineExtension> {
    const extension = await this.extensionRepository.findOne({
      where: { id },
      relations: {
        task: { project: true },
        requester: true,
      },
    });

    if (!extension) {
      throw new NotFoundException(`Không tìm thấy yêu cầu gia hạn có mã ID #${id}`);
    }

    if (extension.status !== ExtensionStatus.PENDING) {
      throw new BadRequestException('Yêu cầu gia hạn này đã được xem xét và xử lý trước đó');
    }

    // Kiểm tra quyền: Admin, Quản lý chính (managerId), hoặc Quản lý phụ (LEAD trong dự án)
    const isManager = extension.task?.project?.managerId === currentUser.id;
    const isAdmin = currentUser.role === UserRole.ADMIN;

    const projectId = extension.task?.projectId;
    let isLead = false;
    if (projectId) {
      const membership = await this.memberRepository.findOne({
        where: {
          projectId,
          userId: currentUser.id,
          roleInProject: ProjectMemberRole.LEAD,
        },
      });
      isLead = !!membership;
    }

    if (!isManager && !isAdmin && !isLead) {
      throw new ForbiddenException(
        'Chỉ Quản trị viên, Quản lý chính hoặc Quản lý phụ (LEAD) của dự án mới có quyền phê duyệt hoặc từ chối yêu cầu gia hạn',
      );
    }

    // Sử dụng Database Transaction cập nhật đồng thời đơn gia hạn và task dueDate
    await this.dataSource.transaction(async (manager) => {
      extension.status = dto.status;
      extension.reviewerId = currentUser.id;
      extension.reviewedAt = new Date();
      if (dto.note) {
        extension.note = dto.note.trim();
      }

      await manager.save(DeadlineExtension, extension);

      if (dto.status === ExtensionStatus.APPROVED) {
        await manager.update(Task, extension.taskId, {
          dueDate: extension.proposedDueDate,
        });
      }
    });

    const reviewedExtension = await this.extensionRepository.findOne({
      where: { id },
      relations: {
        requester: true,
        reviewer: true,
        task: { project: true },
      },
    });

    if (!reviewedExtension) {
      throw new NotFoundException('Không thể tải bản ghi sau khi xét duyệt');
    }

    // Phát sự kiện realtime Socket.IO
    this.eventsGateway.emitToTask(extension.taskId, 'deadline:responded', reviewedExtension);
    if (extension.task?.projectId) {
      this.eventsGateway.emitToProject(
        extension.task.projectId,
        'deadline:responded',
        reviewedExtension,
      );
    }
    this.eventsGateway.emitToUser(
      extension.requesterId,
      'deadline:responded',
      reviewedExtension,
    );

    const isApproved = dto.status === ExtensionStatus.APPROVED;

    // Ghi vết audit log
    await this.activityLogsService.log({
      userId: currentUser.id,
      projectId: extension.task?.projectId,
      action: isApproved ? ActivityAction.APPROVE : ActivityAction.REJECT,
      entityType: ActivityEntityType.EXTENSION,
      entityId: extension.id,
      details: `${isApproved ? 'Phê duyệt' : 'Từ chối'} đơn xin gia hạn công việc "${extension.task?.title || ''}"`,
    });

    // Gửi thông báo cho người làm đơn (Requester)
    await this.notificationsService.create({
      userId: extension.requesterId,
      title: isApproved ? 'Yêu cầu gia hạn được chấp thuận' : 'Yêu cầu gia hạn bị từ chối',
      content: `Đơn xin gia hạn công việc "${extension.task?.title || ''}" của bạn đã được ${isApproved ? 'phê duyệt' : 'từ chối'} bởi ${currentUser.fullName}`,
      type: isApproved ? NotificationType.DEADLINE_APPROVED : NotificationType.DEADLINE_REJECTED,
      referenceType: ReferenceType.EXTENSION,
      referenceId: extension.id,
      projectId: extension.task?.projectId,
    });

    return reviewedExtension;
  }

  /**
   * Lấy danh sách yêu cầu gia hạn trong dự án (cho Tab Yêu Cầu Gia Hạn)
   */
  async findByProject(
    projectId: number,
    query: QueryDeadlineExtensionDto,
    currentUser: AuthenticatedUser,
  ): Promise<DeadlineExtension[]> {
    const project = await this.projectRepository.findOne({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException(`Không tìm thấy dự án có mã ID #${projectId}`);
    }

    // Kiểm tra quyền truy cập dự án
    if (currentUser.role !== UserRole.ADMIN) {
      const isManager = project.managerId === currentUser.id;
      const isMember = await this.memberRepository.findOne({
        where: { projectId, userId: currentUser.id },
      });

      if (!isManager && !isMember) {
        throw new ForbiddenException('Bạn không có quyền truy cập vào dự án này');
      }
    }

    const qb = this.extensionRepository
      .createQueryBuilder('ext')
      .innerJoinAndSelect('ext.task', 'task')
      .innerJoinAndSelect('ext.requester', 'requester')
      .leftJoinAndSelect('ext.reviewer', 'reviewer')
      .where('task.projectId = :projectId', { projectId });

    if (query.status) {
      qb.andWhere('ext.status = :status', { status: query.status });
    }

    qb.orderBy('ext.createdAt', 'DESC');
    return qb.getMany();
  }

  /**
   * Lấy lịch sử yêu cầu gia hạn của một Task cụ thể (cho TaskDetailModal)
   */
  async findByTask(
    taskId: number,
    currentUser: AuthenticatedUser,
  ): Promise<DeadlineExtension[]> {
    const task = await this.taskRepository.findOne({
      where: { id: taskId },
      relations: { project: true },
    });

    if (!task) {
      throw new NotFoundException(`Không tìm thấy công việc có mã ID #${taskId}`);
    }

    // Kiểm tra quyền truy cập dự án
    if (currentUser.role !== UserRole.ADMIN) {
      const isManager = task.project?.managerId === currentUser.id;
      const isMember = await this.memberRepository.findOne({
        where: { projectId: task.projectId, userId: currentUser.id },
      });

      if (!isManager && !isMember) {
        throw new ForbiddenException('Bạn không có quyền xem thông tin công việc này');
      }
    }

    return this.extensionRepository.find({
      where: { taskId },
      relations: {
        requester: true,
        reviewer: true,
      },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Lấy danh sách các yêu cầu gia hạn do chính user đăng nhập gửi
   */
  async findMyExtensions(
    query: QueryDeadlineExtensionDto,
    currentUser: AuthenticatedUser,
  ): Promise<DeadlineExtension[]> {
    const qb = this.extensionRepository
      .createQueryBuilder('ext')
      .innerJoinAndSelect('ext.task', 'task')
      .leftJoinAndSelect('task.project', 'project')
      .innerJoinAndSelect('ext.requester', 'requester')
      .leftJoinAndSelect('ext.reviewer', 'reviewer')
      .where('ext.requesterId = :userId', { userId: currentUser.id });

    if (query.status) {
      qb.andWhere('ext.status = :status', { status: query.status });
    }

    qb.orderBy('ext.createdAt', 'DESC');
    return qb.getMany();
  }

  /**
   * Lấy tất cả yêu cầu gia hạn theo phạm vi quyền hạn (cho trang /extensions tập trung)
   */
  async findAll(
    query: QueryDeadlineExtensionDto,
    currentUser: AuthenticatedUser,
  ): Promise<DeadlineExtension[]> {
    const qb = this.extensionRepository
      .createQueryBuilder('ext')
      .innerJoinAndSelect('ext.task', 'task')
      .leftJoinAndSelect('task.project', 'project')
      .innerJoinAndSelect('ext.requester', 'requester')
      .leftJoinAndSelect('ext.reviewer', 'reviewer');

    if (currentUser.role === UserRole.ADMIN) {
      if (query.projectId) {
        qb.andWhere('task.projectId = :projectId', {
          projectId: query.projectId,
        });
      }
    } else {
      // Tìm các dự án người dùng là Quản lý chính (managerId) hoặc Quản lý phụ (LEAD trong dự án)
      const managedProjects = await this.projectRepository.find({
        where: { managerId: currentUser.id },
        select: { id: true },
      });
      const leadMemberships = await this.memberRepository.find({
        where: {
          userId: currentUser.id,
          roleInProject: ProjectMemberRole.LEAD,
        },
        select: { projectId: true },
      });
      const reviewableProjectIds = Array.from(
        new Set([
          ...managedProjects.map((p) => p.id),
          ...leadMemberships.map((m) => m.projectId),
        ]),
      );

      if (reviewableProjectIds.length > 0) {
        if (query.projectId) {
          if (!reviewableProjectIds.includes(query.projectId)) {
            // Lọc theo dự án không quản lý: chỉ lấy đơn do chính mình gửi
            qb.andWhere(
              'task.projectId = :projectId AND ext.requesterId = :userId',
              {
                projectId: query.projectId,
                userId: currentUser.id,
              },
            );
          } else {
            qb.andWhere('task.projectId = :projectId', {
              projectId: query.projectId,
            });
          }
        } else {
          // Lấy tất cả yêu cầu trong các dự án quản lý/LEAD, HOẶC do chính mình gửi
          qb.andWhere(
            '(task.projectId IN (:...reviewableProjectIds) OR ext.requesterId = :userId)',
            {
              reviewableProjectIds,
              userId: currentUser.id,
            },
          );
        }
      } else {
        // Chỉ là thành viên thông thường không có quyền quản lý/LEAD: chỉ lấy đơn của chính mình
        qb.andWhere('ext.requesterId = :userId', { userId: currentUser.id });
        if (query.projectId) {
          qb.andWhere('task.projectId = :projectId', {
            projectId: query.projectId,
          });
        }
      }
    }

    if (query.status) {
      qb.andWhere('ext.status = :status', { status: query.status });
    }

    qb.orderBy('ext.createdAt', 'DESC');
    return qb.getMany();
  }
}
