import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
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
  ExtensionStatus,
  ProjectMemberRole,
  TaskStatus,
  UserRole,
} from '../../common/constants/system.constant';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

@Injectable()
export class DeadlineExtensionsService {
  private readonly logger = new Logger(DeadlineExtensionsService.name);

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
    const currentDueTime = new Date(task.dueDate).setHours(0, 0, 0, 0);
    const proposedDueTime = new Date(dto.proposedDueDate).setHours(0, 0, 0, 0);

    if (proposedDueTime <= currentDueTime) {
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

    this.logger.log(
      `Yêu cầu gia hạn #${fullExtension.id} cho Task #${taskId} được tạo bởi User #${currentUser.id}`,
    );

    return fullExtension;
  }

  /**
   * Quản lý dự án (PM) hoặc Admin duyệt / từ chối yêu cầu gia hạn (Transaction)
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

    // Kiểm tra quyền: PM phụ trách dự án hoặc Quản trị viên
    const isManager = extension.task?.project?.managerId === currentUser.id;
    const isAdmin = currentUser.role === UserRole.ADMIN;

    if (!isManager && !isAdmin) {
      throw new ForbiddenException(
        'Chỉ Quản trị viên hoặc Quản lý chính (LEAD) của dự án mới có quyền phê duyệt hoặc từ chối yêu cầu gia hạn',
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

    this.logger.log(
      `Yêu cầu gia hạn #${id} đã được ${dto.status} bởi User #${currentUser.id}`,
    );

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
}
