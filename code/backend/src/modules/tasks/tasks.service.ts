import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Task } from './entities/task.entity';
import { Project } from '../projects/entities/project.entity';
import { ProjectMember } from '../project-members/entities/project-member.entity';
import { User } from '../users/entities/user.entity';
import { Notification } from '../notifications/entities/notification.entity';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { UpdateTaskStatusDto } from './dto/update-task-status.dto';
import { QueryTaskDto } from './dto/query-task.dto';
import {
  ActivityAction,
  ActivityEntityType,
  NotificationType,
  ProjectMemberRole,
  ReferenceType,
  TaskPriority,
  TaskStatus,
  UserRole,
  UserStatus,
} from '../../common/constants/system.constant';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { EventsGateway } from '../events/events.gateway';
import { NotificationsService } from '../notifications/notifications.service';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';
import { compareDateStrings, getLocalDateString } from '../../common/utils/date.util';

@Injectable()
export class TasksService implements OnApplicationBootstrap {
  constructor(
    @InjectRepository(Task)
    private readonly taskRepository: Repository<Task>,
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
    @InjectRepository(ProjectMember)
    private readonly memberRepository: Repository<ProjectMember>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    private readonly eventsGateway: EventsGateway,
    private readonly notificationsService: NotificationsService,
    private readonly activityLogsService: ActivityLogsService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.seedInitialTasks();
  }

  private async seedInitialTasks(): Promise<void> {
    const count = await this.taskRepository.count();
    if (count === 0) {
      const firstProject = await this.projectRepository.findOne({
        order: { id: 'ASC' },
      });

      if (firstProject) {
        const pmUser = await this.userRepository.findOne({ where: { role: UserRole.PM } });
        const devUser = await this.userRepository.findOne({ where: { role: UserRole.MEMBER } });

        const creatorId = pmUser ? pmUser.id : firstProject.managerId;
        const assigneeDev = devUser ? [devUser] : [];
        const assigneePm = pmUser ? [pmUser] : [];
        const assigneeBoth = devUser && pmUser ? [devUser, pmUser] : assigneePm;

        await this.taskRepository.save([
          {
            projectId: firstProject.id,
            title: 'Khởi tạo cấu trúc phân hệ Task & Kanban Board',
            description:
              'Thiết kế bảng dữ liệu tasks trong CSDL MySQL, tạo DTO validation và REST API Swagger.',
            status: TaskStatus.DONE,
            priority: TaskPriority.HIGH,
            assigneeId: creatorId,
            assignees: assigneePm,
            creatorId,
            startDate: '2026-10-01',
            dueDate: '2026-10-05',
            completedAt: new Date('2026-10-05T10:00:00Z'),
          },
          {
            projectId: firstProject.id,
            title: 'Tích hợp thư viện kéo thả thẻ Kanban tương tác',
            description:
              'Xây dựng 3 cột TODO, IN_PROGRESS, DONE với animation mượt mà, hỗ trợ cập nhật trạng thái tức thì.',
            status: TaskStatus.IN_PROGRESS,
            priority: TaskPriority.URGENT,
            assigneeId: devUser?.id || creatorId,
            assignees: assigneeDev,
            creatorId,
            startDate: '2026-10-06',
            dueDate: '2026-10-12',
          },
          {
            projectId: firstProject.id,
            title: 'Tách biệt Tab Bảng Kanban và Tab Danh Sách Task',
            description:
              'Cung cấp trải nghiệm theo dõi tiến độ đa góc nhìn: dạng bảng thông tin chi tiết và dạng thẻ Kanban.',
            status: TaskStatus.IN_PROGRESS,
            priority: TaskPriority.HIGH,
            assigneeId: devUser?.id || creatorId,
            assignees: assigneeBoth,
            creatorId,
            startDate: '2026-10-07',
            dueDate: '2026-10-14',
          },
          {
            projectId: firstProject.id,
            title: 'Viết tài liệu kiểm thử chức năng phân quyền Task',
            description:
              'Kiểm tra quyền cập nhật của Assignee trên công việc của mình và toàn quyền của PM/Admin.',
            status: TaskStatus.TODO,
            priority: TaskPriority.MEDIUM,
            assigneeId: devUser?.id || creatorId,
            assignees: assigneeDev,
            creatorId,
            startDate: '2026-10-15',
            dueDate: '2026-10-20',
          },
          {
            projectId: firstProject.id,
            title: 'Nghiên cứu tích hợp hệ thống Comment & Xin gia hạn deadline',
            description:
              'Chuẩn bị đặc tả nghiệp vụ luồng xin gia hạn hạn chót và trao đổi bình luận thời gian thực.',
            status: TaskStatus.TODO,
            priority: TaskPriority.LOW,
            assigneeId: creatorId,
            assignees: assigneePm,
            creatorId,
            startDate: '2026-10-20',
            dueDate: '2026-10-25',
          },
        ]);
      }
    } else {
      // Tự động đồng bộ các task hiện có sang quan hệ ManyToMany task_assignees
      const existingTasks = await this.taskRepository.find({
        relations: { assignees: true },
      });
      for (const t of existingTasks) {
        if ((!t.assignees || t.assignees.length === 0) && t.assigneeId) {
          const user = await this.userRepository.findOne({ where: { id: t.assigneeId } });
          if (user) {
            t.assignees = [user];
            await this.taskRepository.save(t);
          }
        }
      }
    }
  }

  async findAll(
    query: QueryTaskDto,
    currentUser: AuthenticatedUser,
  ): Promise<Task[]> {
    const qb = this.taskRepository
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.project', 'project')
      .leftJoinAndSelect('task.assignees', 'assignees')
      .leftJoinAndSelect('task.assignee', 'assignee')
      .leftJoinAndSelect('task.creator', 'creator');

    // 1. Phân quyền truy xuất theo vai trò (Data Scoping):
    if (currentUser.role === UserRole.ADMIN) {
      // Admin: Xem toàn bộ các task trên toàn hệ thống
    } else if (currentUser.role === UserRole.PM) {
      // PM: Xem toàn bộ các task trong các dự án PM quản lý (hoặc làm LEAD)
      qb.andWhere(
        '(project.managerId = :currentUserId OR EXISTS (SELECT 1 FROM project_members pm WHERE pm.project_id = task.projectId AND pm.user_id = :currentUserId AND pm.role_in_project = :leadRole))',
        { currentUserId: currentUser.id, leadRole: ProjectMemberRole.LEAD },
      );
    } else {
      // MEMBER: Luôn luôn chỉ xem các công việc được phân công cho chính mình
      qb.andWhere(
        '(task.assigneeId = :currentUserId OR EXISTS (SELECT 1 FROM task_assignees ta WHERE ta.task_id = task.id AND ta.user_id = :currentUserId))',
        { currentUserId: currentUser.id },
      );
    }

    // 2. Lọc theo Dự án:
    if (query.projectId) {
      qb.andWhere('task.projectId = :projectId', { projectId: query.projectId });
    }

    // 3. Lọc theo Trạng thái:
    if (query.status) {
      qb.andWhere('task.status = :status', { status: query.status });
    }

    // 4. Lọc theo Độ ưu tiên:
    if (query.priority) {
      qb.andWhere('task.priority = :priority', { priority: query.priority });
    }

    // 5. Lọc theo Người được giao việc:
    if (query.assigneeId) {
      qb.andWhere(
        '(task.assigneeId = :assigneeId OR EXISTS (SELECT 1 FROM task_assignees ta WHERE ta.task_id = task.id AND ta.user_id = :assigneeId))',
        { assigneeId: query.assigneeId },
      );
    }

    // 6. Lọc theo Cột mốc:
    if (query.milestoneId) {
      qb.andWhere('task.milestoneId = :milestoneId', { milestoneId: query.milestoneId });
    }

    // 7. Lọc Task Quá Hạn:
    if (query.isOverdue) {
      qb.andWhere(
        'task.dueDate IS NOT NULL AND task.dueDate < :today AND task.status != :doneStatus',
        { today: getLocalDateString(), doneStatus: TaskStatus.DONE },
      );
    }

    // 8. Tìm kiếm từ khóa:
    if (query.search && query.search.trim()) {
      const keyword = `%${query.search.trim()}%`;
      qb.andWhere(
        '(task.title LIKE :keyword OR task.description LIKE :keyword)',
        { keyword },
      );
    }

    qb.orderBy('task.dueDate', 'ASC').addOrderBy('task.createdAt', 'DESC');

    return qb.getMany();
  }

  async findByProject(
    projectId: number,
    query: QueryTaskDto,
    currentUser: AuthenticatedUser,
  ): Promise<Task[]> {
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
        throw new ForbiddenException('Bạn không có quyền xem công việc của dự án này');
      }
    }

    const qb = this.taskRepository
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.project', 'project')
      .leftJoinAndSelect('task.assignees', 'assignees')
      .leftJoinAndSelect('task.assignee', 'assignee')
      .leftJoinAndSelect('task.creator', 'creator')
      .where('task.projectId = :projectId', { projectId });

    if (query.status) {
      qb.andWhere('task.status = :status', { status: query.status });
    }

    if (query.priority) {
      qb.andWhere('task.priority = :priority', { priority: query.priority });
    }

    if (query.assigneeId) {
      qb.andWhere(
        '(task.assigneeId = :assigneeId OR EXISTS (SELECT 1 FROM task_assignees ta WHERE ta.task_id = task.id AND ta.user_id = :assigneeId))',
        { assigneeId: query.assigneeId },
      );
    }

    if (query.milestoneId) {
      qb.andWhere('task.milestoneId = :milestoneId', { milestoneId: query.milestoneId });
    }

    if (query.search && query.search.trim()) {
      const keyword = `%${query.search.trim()}%`;
      qb.andWhere(
        '(task.title LIKE :keyword OR task.description LIKE :keyword)',
        { keyword },
      );
    }

    qb.orderBy('task.createdAt', 'DESC');

    return qb.getMany();
  }

  async findOne(id: number, currentUser: AuthenticatedUser): Promise<Task> {
    const task = await this.taskRepository.findOne({
      where: { id },
      relations: { project: true, assignees: true, assignee: true, creator: true },
    });

    if (!task) {
      throw new NotFoundException(`Không tìm thấy công việc có mã ID #${id}`);
    }

    // Kiểm tra quyền truy cập dự án
    if (currentUser.role !== UserRole.ADMIN) {
      const isManager = task.project.managerId === currentUser.id;
      const isMember = await this.memberRepository.findOne({
        where: { projectId: task.projectId, userId: currentUser.id },
      });

      if (!isManager && !isMember) {
        throw new ForbiddenException('Bạn không có quyền xem công việc này');
      }
    }

    return task;
  }

  async create(
    projectId: number,
    createTaskDto: CreateTaskDto,
    currentUser: AuthenticatedUser,
  ): Promise<Task> {
    const project = await this.projectRepository.findOne({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException(`Không tìm thấy dự án có mã ID #${projectId}`);
    }

    // Quyền: Chỉ Admin, PM của dự án, hoặc Trưởng nhóm (LEAD) mới được tạo task
    if (
      currentUser.role !== UserRole.ADMIN &&
      project.managerId !== currentUser.id
    ) {
      const member = await this.memberRepository.findOne({
        where: { projectId, userId: currentUser.id },
      });
      if (!member || member.roleInProject !== ProjectMemberRole.LEAD) {
        throw new ForbiddenException(
          'Chỉ Quản trị viên, Quản lý dự án hoặc Trưởng nhóm (LEAD) mới có quyền tạo công việc',
        );
      }
    }

    // Trích xuất danh sách ID người thực hiện (hỗ trợ nhiều người và đơn người)
    let targetAssigneeIds: number[] = [];
    if (Array.isArray(createTaskDto.assigneeIds)) {
      targetAssigneeIds = [...new Set(createTaskDto.assigneeIds)];
    } else if (createTaskDto.assigneeId) {
      targetAssigneeIds = [createTaskDto.assigneeId];
    }

    let assignees: User[] = [];
    if (targetAssigneeIds.length > 0) {
      assignees = await this.userRepository.find({
        where: { id: In(targetAssigneeIds), status: UserStatus.ACTIVE },
      });
      if (assignees.length !== targetAssigneeIds.length) {
        throw new NotFoundException('Một hoặc nhiều người được phân công không tồn tại hoặc đã bị khóa');
      }

      // Nghiệp vụ: Không thể giao việc cho Quản trị viên hệ thống
      const hasAdmin = assignees.some((u) => u.role === UserRole.ADMIN);
      if (hasAdmin) {
        throw new BadRequestException('Không thể phân công công việc cho Quản trị viên hệ thống');
      }

      const members = await this.memberRepository.find({
        where: { projectId, userId: In(targetAssigneeIds) },
      });
      if (members.length !== targetAssigneeIds.length) {
        throw new BadRequestException('Một hoặc nhiều người được phân công chưa tham gia vào dự án này');
      }
    }

    if (
      createTaskDto.startDate &&
      createTaskDto.dueDate &&
      compareDateStrings(createTaskDto.startDate, createTaskDto.dueDate) > 0
    ) {
      throw new BadRequestException(
        'Ngày bắt đầu không được lớn hơn hạn hoàn thành công việc',
      );
    }

    const status = createTaskDto.status || TaskStatus.TODO;
    const task = this.taskRepository.create({
      projectId,
      title: createTaskDto.title.trim(),
      description: createTaskDto.description?.trim(),
      priority: createTaskDto.priority || TaskPriority.MEDIUM,
      status,
      assigneeId: targetAssigneeIds[0] ?? null,
      assignees,
      milestoneId: createTaskDto.milestoneId,
      startDate: createTaskDto.startDate,
      dueDate: createTaskDto.dueDate,
      creatorId: currentUser.id,
      completedAt: status === TaskStatus.DONE ? new Date() : undefined,
    });

    const saved = await this.taskRepository.save(task);
    const fullTask = await this.findOne(saved.id, currentUser);

    // Ghi vết audit log
    await this.activityLogsService.log({
      userId: currentUser.id,
      projectId,
      action: ActivityAction.CREATE,
      entityType: ActivityEntityType.TASK,
      entityId: saved.id,
      details: `Tạo công việc "${saved.title}"`,
    });

    // Gửi thông báo cho nhân sự được phân công (nếu không phải chính người tạo)
    if (assignees && assignees.length > 0) {
      for (const assignee of assignees) {
        if (assignee.id !== currentUser.id) {
          await this.notificationsService.create({
            userId: assignee.id,
            title: 'Phân công công việc mới',
            content: `Bạn được phân công công việc "${saved.title}" trong dự án ${project.name}`,
            type: NotificationType.TASK_ASSIGNED,
            referenceType: ReferenceType.TASK,
            referenceId: saved.id,
            projectId: project.id,
          });
        }
      }
    }

    // Gửi thông báo công việc mới cho Quản lý dự án (nếu người tạo không phải chính PM)
    if (project.managerId && project.managerId !== currentUser.id) {
      await this.notificationsService.create({
        userId: project.managerId,
        title: 'Công việc mới trong dự án',
        content: `${currentUser.fullName} đã tạo công việc "${saved.title}" trong dự án ${project.name}`,
        type: NotificationType.TASK_CREATED,
        referenceType: ReferenceType.TASK,
        referenceId: saved.id,
        projectId: project.id,
      });
    }

    // Phát sự kiện realtime tới toàn bộ dự án
    this.eventsGateway.emitToProject(projectId, 'task:assigned', fullTask);

    return fullTask;
  }

  async update(
    id: number,
    updateTaskDto: UpdateTaskDto,
    currentUser: AuthenticatedUser,
  ): Promise<Task> {
    const task = await this.taskRepository.findOne({
      where: { id },
      relations: { project: true, assignees: true },
    });

    if (!task) {
      throw new NotFoundException(`Không tìm thấy công việc có mã ID #${id}`);
    }

    // Quyền: Chỉ Admin, PM của dự án, hoặc Trưởng nhóm (LEAD) mới được chỉnh sửa toàn diện task
    if (
      currentUser.role !== UserRole.ADMIN &&
      task.project.managerId !== currentUser.id
    ) {
      const member = await this.memberRepository.findOne({
        where: { projectId: task.projectId, userId: currentUser.id },
      });
      if (!member || member.roleInProject !== ProjectMemberRole.LEAD) {
        throw new ForbiddenException(
          'Chỉ Quản trị viên, Quản lý dự án hoặc Trưởng nhóm (LEAD) mới có quyền chỉnh sửa công việc',
        );
      }
    }

    let targetAssigneeIds: number[] | null = null;
    if (Array.isArray(updateTaskDto.assigneeIds)) {
      targetAssigneeIds = [...new Set(updateTaskDto.assigneeIds)];
    } else if (updateTaskDto.assigneeId !== undefined) {
      targetAssigneeIds = updateTaskDto.assigneeId === null ? [] : [updateTaskDto.assigneeId];
    }

    if (targetAssigneeIds !== null) {
      if (targetAssigneeIds.length === 0) {
        task.assignees = [];
        task.assigneeId = undefined;
      } else {
        const assignees = await this.userRepository.find({
          where: { id: In(targetAssigneeIds), status: UserStatus.ACTIVE },
        });
        if (assignees.length !== targetAssigneeIds.length) {
          throw new NotFoundException('Một hoặc nhiều người được phân công không tồn tại hoặc đã bị khóa');
        }

        // Nghiệp vụ: Không thể giao việc cho Quản trị viên hệ thống
        const hasAdmin = assignees.some((u) => u.role === UserRole.ADMIN);
        if (hasAdmin) {
          throw new BadRequestException('Không thể phân công công việc cho Quản trị viên hệ thống');
        }

        const members = await this.memberRepository.find({
          where: { projectId: task.projectId, userId: In(targetAssigneeIds) },
        });
        if (members.length !== targetAssigneeIds.length) {
          throw new BadRequestException('Một hoặc nhiều người được phân công chưa tham gia vào dự án này');
        }

        task.assignees = assignees;
        task.assigneeId = assignees[0]?.id;
      }
    }

    const nextStartDate =
      updateTaskDto.startDate !== undefined
        ? updateTaskDto.startDate
        : task.startDate;
    const nextDueDate =
      updateTaskDto.dueDate !== undefined
        ? updateTaskDto.dueDate
        : task.dueDate;

    if (
      nextStartDate &&
      nextDueDate &&
      compareDateStrings(nextStartDate, nextDueDate) > 0
    ) {
      throw new BadRequestException(
        'Ngày bắt đầu không được lớn hơn hạn hoàn thành công việc',
      );
    }

    if (updateTaskDto.title) {
      task.title = updateTaskDto.title.trim();
    }
    if (updateTaskDto.description !== undefined) {
      task.description = updateTaskDto.description?.trim();
    }
    if (updateTaskDto.priority) {
      task.priority = updateTaskDto.priority;
    }
    if (updateTaskDto.startDate !== undefined) {
      task.startDate = updateTaskDto.startDate;
    }
    if (updateTaskDto.dueDate !== undefined) {
      task.dueDate = updateTaskDto.dueDate;
    }
    if (updateTaskDto.milestoneId !== undefined) {
      task.milestoneId = updateTaskDto.milestoneId ?? undefined;
    }

    if (updateTaskDto.status && updateTaskDto.status !== task.status) {
      if (updateTaskDto.status === TaskStatus.DONE) {
        task.completedAt = new Date();
      } else {
        task.completedAt = undefined;
      }
      task.status = updateTaskDto.status;
    }

    await this.taskRepository.save(task);
    const updatedTask = await this.findOne(id, currentUser);

    // Ghi vết audit log
    await this.activityLogsService.log({
      userId: currentUser.id,
      projectId: task.projectId,
      action: ActivityAction.UPDATE,
      entityType: ActivityEntityType.TASK,
      entityId: task.id,
      details: `Cập nhật thông tin công việc "${task.title}"`,
    });

    if (task.assignees && task.assignees.length > 0) {
      for (const assignee of task.assignees) {
        if (assignee.id !== currentUser.id) {
          await this.notificationsService.create({
            userId: assignee.id,
            title: 'Cập nhật công việc',
            content: `Công việc "${task.title}" vừa được cập nhật thông tin`,
            type: NotificationType.TASK_UPDATED,
            referenceType: ReferenceType.TASK,
            referenceId: task.id,
            projectId: task.projectId,
          });
        }
      }
    }

    // Nếu người cập nhật không phải Quản lý dự án, thông báo thêm cho PM
    if (
      task.project?.managerId &&
      task.project.managerId !== currentUser.id &&
      !task.assignees?.some((a) => a.id === task.project.managerId)
    ) {
      await this.notificationsService.create({
        userId: task.project.managerId,
        title: 'Cập nhật công việc',
        content: `${currentUser.fullName} đã cập nhật thông tin công việc "${task.title}"`,
        type: NotificationType.TASK_UPDATED,
        referenceType: ReferenceType.TASK,
        referenceId: task.id,
        projectId: task.projectId,
      });
    }

    this.eventsGateway.emitToProject(task.projectId, 'task:updated', updatedTask);
    return updatedTask;
  }

  async updateStatus(
    id: number,
    updateStatusDto: UpdateTaskStatusDto,
    currentUser: AuthenticatedUser,
  ): Promise<Task> {
    const task = await this.taskRepository.findOne({
      where: { id },
      relations: { project: true, assignees: true },
    });

    if (!task) {
      throw new NotFoundException(`Không tìm thấy công việc có mã ID #${id}`);
    }

    // Phân quyền theo quyết định thống nhất:
    // Admin, PM quản lý dự án, HOẶC bất kỳ Assignee nào được giao công việc này
    const isAdmin = currentUser.role === UserRole.ADMIN;
    const isManager = task.project.managerId === currentUser.id;
    const isAssignee =
      task.assignees?.some((a) => a.id === currentUser.id) ||
      task.assigneeId === currentUser.id;

    if (!isAdmin && !isManager && !isAssignee) {
      throw new ForbiddenException(
        'Bạn chỉ có quyền cập nhật trạng thái các công việc được giao cho chính mình',
      );
    }

    if (updateStatusDto.status !== task.status) {
      const oldStatus = task.status;
      if (updateStatusDto.status === TaskStatus.DONE) {
        task.completedAt = new Date();
      } else {
        task.completedAt = undefined;
      }
      task.status = updateStatusDto.status;
      await this.taskRepository.save(task);

      const fullTask = await this.findOne(id, currentUser);

      // Ghi vết audit log
      await this.activityLogsService.log({
        userId: currentUser.id,
        projectId: task.projectId,
        action: ActivityAction.STATUS_CHANGE,
        entityType: ActivityEntityType.TASK,
        entityId: task.id,
        details: `Đổi trạng thái công việc "${task.title}" từ ${oldStatus} sang ${task.status}`,
      });

      // Phát realtime qua Socket.IO tới toàn bộ dự án và room của task
      this.eventsGateway.emitToProject(task.projectId, 'task:status-changed', fullTask);
      this.eventsGateway.emitToTask(task.id, 'task:status-changed', fullTask);

      // Gửi notification cho PM nếu người đổi không phải PM
      if (task.project.managerId && task.project.managerId !== currentUser.id) {
        await this.notificationsService.create({
          userId: task.project.managerId,
          title: 'Cập nhật trạng thái công việc',
          content: `${currentUser.fullName} đã chuyển trạng thái công việc "${task.title}" sang ${task.status}`,
          type: NotificationType.TASK_STATUS_CHANGED,
          referenceType: ReferenceType.TASK,
          referenceId: task.id,
          projectId: task.projectId,
        });
      }

      // Gửi notification cho assignee nếu người đổi không phải assignee
      if (task.assignees && task.assignees.length > 0) {
        for (const assignee of task.assignees) {
          if (assignee.id !== currentUser.id && assignee.id !== task.project.managerId) {
            await this.notificationsService.create({
              userId: assignee.id,
              title: 'Trạng thái công việc đã thay đổi',
              content: `Công việc "${task.title}" đã được chuyển sang trạng thái ${task.status}`,
              type: NotificationType.TASK_STATUS_CHANGED,
              referenceType: ReferenceType.TASK,
              referenceId: task.id,
              projectId: task.projectId,
            });
          }
        }
      }

      return fullTask;
    }

    return this.findOne(id, currentUser);
  }

  async remove(id: number, currentUser: AuthenticatedUser): Promise<void> {
    const task = await this.taskRepository.findOne({
      where: { id },
      relations: { project: true },
    });

    if (!task) {
      throw new NotFoundException(`Không tìm thấy công việc có mã ID #${id}`);
    }

    // Quyền: Chỉ Admin, PM của dự án, hoặc Trưởng nhóm (LEAD) mới được xóa task
    if (
      currentUser.role !== UserRole.ADMIN &&
      task.project.managerId !== currentUser.id
    ) {
      const member = await this.memberRepository.findOne({
        where: { projectId: task.projectId, userId: currentUser.id },
      });
      if (!member || member.roleInProject !== ProjectMemberRole.LEAD) {
        throw new ForbiddenException(
          'Chỉ Quản trị viên, Quản lý dự án hoặc Trưởng nhóm (LEAD) mới có quyền xóa công việc',
        );
      }
    }

    // Ghi vết audit log trước khi xóa
    await this.activityLogsService.log({
      userId: currentUser.id,
      projectId: task.projectId,
      action: ActivityAction.DELETE,
      entityType: ActivityEntityType.TASK,
      entityId: task.id,
      details: `Xóa công việc "${task.title}"`,
    });

    await this.taskRepository.remove(task);
  }

  /**
   * Lấy danh sách các công việc mới được phân công cho người dùng mà chưa xác nhận/chưa đọc
   */
  async findMyNewTasks(userId: number): Promise<Task[]> {
    const unreadNotifs = await this.notificationRepository.find({
      where: {
        userId,
        type: NotificationType.TASK_ASSIGNED,
        isRead: false,
      },
      select: { referenceId: true },
    });

    const taskIds = unreadNotifs
      .map((n) => n.referenceId)
      .filter((id): id is number => typeof id === 'number');

    if (taskIds.length === 0) {
      return [];
    }

    return this.taskRepository.find({
      where: {
        id: In(taskIds),
        status: In([TaskStatus.TODO, TaskStatus.IN_PROGRESS]),
      },
      relations: {
        project: true,
        assignees: true,
        creator: true,
      },
      order: {
        dueDate: 'ASC',
        createdAt: 'DESC',
      },
    });
  }

  /**
   * Đánh dấu xác nhận đã xem các công việc mới (chuyển notification sang isRead = true)
   */
  async acknowledgeNewTasks(
    userId: number,
    taskIds?: number[],
  ): Promise<{ success: boolean; affected: number }> {
    const qb = this.notificationRepository
      .createQueryBuilder()
      .update(Notification)
      .set({ isRead: true, readAt: new Date() })
      .where('userId = :userId AND type = :type AND isRead = false', {
        userId,
        type: NotificationType.TASK_ASSIGNED,
      });

    if (taskIds && taskIds.length > 0) {
      qb.andWhere('referenceId IN (:...taskIds)', { taskIds });
    }

    const res = await qb.execute();
    return { success: true, affected: res.affected || 0 };
  }
}
