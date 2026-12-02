import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Project } from './entities/project.entity';
import { ProjectMember } from '../project-members/entities/project-member.entity';
import { User } from '../users/entities/user.entity';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { QueryProjectDto } from './dto/query-project.dto';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import {
  ActivityAction,
  ActivityEntityType,
  NotificationType,
  ProjectMemberRole,
  ProjectStatus,
  ReferenceType,
  SYSTEM_CONSTANTS,
  UserRole,
  UserStatus,
} from '../../common/constants/system.constant';
import { NotificationsService } from '../notifications/notifications.service';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';
import { compareDateStrings } from '../../common/utils/date.util';

export interface PaginatedResult<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

@Injectable()
export class ProjectsService implements OnApplicationBootstrap {
  constructor(
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
    @InjectRepository(ProjectMember)
    private readonly memberRepository: Repository<ProjectMember>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly dataSource: DataSource,
    private readonly notificationsService: NotificationsService,
    private readonly activityLogsService: ActivityLogsService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.seedInitialProjects();
  }

  private async seedInitialProjects(): Promise<void> {
    const count = await this.projectRepository.count();
    if (count === 0) {
      const pmUser = await this.userRepository.findOne({ where: { role: UserRole.PM } });
      const memberUser = await this.userRepository.findOne({ where: { role: UserRole.MEMBER } });

      if (pmUser) {
        await this.dataSource.transaction(async (manager) => {
          const project1 = manager.create(Project, {
            name: 'Hệ thống Quản lý Nguồn lực Doanh nghiệp (ERP)',
            description:
              'Phát triển phân hệ quản lý kho bãi, nhân sự và chuỗi cung ứng đồng bộ đa nền tảng.',
            status: ProjectStatus.IN_PROGRESS,
            startDate: '2026-09-01',
            dueDate: '2026-12-30',
            managerId: pmUser.id,
          });
          const savedP1 = await manager.save(Project, project1);

          await manager.save(ProjectMember, {
            projectId: savedP1.id,
            userId: pmUser.id,
            roleInProject: ProjectMemberRole.LEAD,
          });

          if (memberUser) {
            await manager.save(ProjectMember, {
              projectId: savedP1.id,
              userId: memberUser.id,
              roleInProject: ProjectMemberRole.MEMBER,
            });
          }

          const project2 = manager.create(Project, {
            name: 'Nền tảng Chăm sóc Khách hàng Tự động (CRM)',
            description:
              'Xây dựng hệ thống tự động hóa marketing, ticket hỗ trợ kỹ thuật và phân tích kênh bán.',
            status: ProjectStatus.PLANNING,
            startDate: '2026-10-15',
            dueDate: '2027-01-20',
            managerId: pmUser.id,
          });
          const savedP2 = await manager.save(Project, project2);

          await manager.save(ProjectMember, {
            projectId: savedP2.id,
            userId: pmUser.id,
            roleInProject: ProjectMemberRole.LEAD,
          });
        });
      }
    }
  }

  async create(
    createProjectDto: CreateProjectDto,
    currentUser: AuthenticatedUser,
  ): Promise<Project> {
    let managerId = currentUser.id;
    if (currentUser.role === UserRole.ADMIN && createProjectDto.managerId) {
      managerId = createProjectDto.managerId;
    } else if (currentUser.role === UserRole.PM) {
      managerId = currentUser.id;
    }

    if (
      createProjectDto.startDate &&
      createProjectDto.dueDate &&
      compareDateStrings(createProjectDto.startDate, createProjectDto.dueDate) > 0
    ) {
      throw new BadRequestException(
        'Ngày bắt đầu không được lớn hơn hạn hoàn thành dự án',
      );
    }

    const managerUser = await this.userRepository.findOne({
      where: { id: managerId, status: UserStatus.ACTIVE },
    });

    if (!managerUser) {
      throw new NotFoundException('Người quản lý (PM) được chỉ định không tồn tại hoặc đã bị khóa');
    }

    const savedProjectId = await this.dataSource.transaction(async (manager) => {
      const project = manager.create(Project, {
        name: createProjectDto.name.trim(),
        description: createProjectDto.description?.trim(),
        status: createProjectDto.status || ProjectStatus.PLANNING,
        startDate: createProjectDto.startDate,
        dueDate: createProjectDto.dueDate,
        managerId,
      });

      const savedProject = await manager.save(Project, project);

      // Tự động gán người quản lý làm LEAD trong danh sách thành viên dự án nếu không phải Admin
      if (managerUser.role !== UserRole.ADMIN) {
        const initialMember = manager.create(ProjectMember, {
          projectId: savedProject.id,
          userId: managerId,
          roleInProject: ProjectMemberRole.LEAD,
        });
        await manager.save(ProjectMember, initialMember);
      }

      return savedProject.id;
    });

    // Ghi vết audit log
    await this.activityLogsService.log({
      userId: currentUser.id,
      projectId: savedProjectId,
      action: ActivityAction.CREATE,
      entityType: ActivityEntityType.PROJECT,
      entityId: savedProjectId,
      details: `Khởi tạo dự án "${createProjectDto.name}"`,
    });

    // Thông báo cho các quản trị viên hệ thống (Admin) khi có dự án mới
    const activeAdmins = await this.userRepository.find({
      where: { role: UserRole.ADMIN, status: UserStatus.ACTIVE },
      select: { id: true },
    });
    for (const admin of activeAdmins) {
      if (admin.id === currentUser.id && currentUser.role === UserRole.ADMIN) {
        // Thông báo xác nhận cho chính Admin khởi tạo dự án
        await this.notificationsService.create({
          userId: admin.id,
          title: 'Khởi tạo dự án thành công',
          content: `Bạn đã khởi tạo thành công dự án "${createProjectDto.name}"`,
          type: NotificationType.PROJECT_UPDATED,
          referenceType: ReferenceType.PROJECT,
          referenceId: savedProjectId,
        });
      } else if (admin.id !== currentUser.id) {
        await this.notificationsService.create({
          userId: admin.id,
          title: 'Dự án mới được khởi tạo',
          content: `${currentUser.fullName} vừa khởi tạo dự án mới "${createProjectDto.name}"`,
          type: NotificationType.PROJECT_UPDATED,
          referenceType: ReferenceType.PROJECT,
          referenceId: savedProjectId,
        });
      }
    }

    return this.findOne(savedProjectId, currentUser);
  }

  async findAll(
    query: QueryProjectDto,
    currentUser: AuthenticatedUser,
  ): Promise<PaginatedResult<Project>> {
    const page = query.page && query.page > 0 ? query.page : SYSTEM_CONSTANTS.DEFAULT_PAGE;
    const limit = query.limit && query.limit > 0 ? query.limit : SYSTEM_CONSTANTS.DEFAULT_LIMIT;
    const skip = (page - 1) * limit;

    const queryBuilder = this.projectRepository
      .createQueryBuilder('project')
      .leftJoinAndSelect('project.manager', 'manager')
      .leftJoinAndSelect('project.members', 'members')
      .leftJoinAndSelect('members.user', 'memberUser');

    // Phân quyền dữ liệu theo vai trò
    if (currentUser.role === UserRole.ADMIN) {
      // Admin xem tất cả các dự án trong hệ thống
    } else if (currentUser.role === UserRole.PM) {
      // PM xem các dự án mình quản lý HOẶC là thành viên tham gia
      queryBuilder.andWhere(
        '(project.managerId = :userId OR EXISTS (SELECT 1 FROM project_members pm WHERE pm.project_id = project.id AND pm.user_id = :userId))',
        { userId: currentUser.id },
      );
    } else {
      // Member chỉ xem các dự án mà mình được gán vào
      queryBuilder.andWhere(
        'EXISTS (SELECT 1 FROM project_members pm WHERE pm.project_id = project.id AND pm.user_id = :userId)',
        { userId: currentUser.id },
      );
    }

    // Lọc theo trạng thái
    if (query.status) {
      queryBuilder.andWhere('project.status = :status', { status: query.status });
    }

    // Tìm kiếm theo tên dự án
    if (query.search && query.search.trim()) {
      const searchKeyword = `%${query.search.trim()}%`;
      queryBuilder.andWhere('project.name LIKE :searchKeyword', { searchKeyword });
    }

    queryBuilder.orderBy('project.createdAt', 'DESC');
    queryBuilder.skip(skip).take(limit);

    const [data, totalItems] = await queryBuilder.getManyAndCount();
    const totalPages = Math.ceil(totalItems / limit);

    return {
      data,
      meta: {
        page,
        limit,
        totalItems,
        totalPages,
      },
    };
  }

  async findOne(id: number, currentUser: AuthenticatedUser): Promise<Project> {
    const project = await this.projectRepository
      .createQueryBuilder('project')
      .leftJoinAndSelect('project.manager', 'manager')
      .leftJoinAndSelect('project.members', 'members')
      .leftJoinAndSelect('members.user', 'memberUser')
      .where('project.id = :id', { id })
      .getOne();

    if (!project) {
      throw new NotFoundException(`Không tìm thấy dự án có mã ID #${id}`);
    }

    // Kiểm tra quyền truy cập (Resource Ownership Guard)
    if (currentUser.role !== UserRole.ADMIN) {
      const isManager = project.managerId === currentUser.id;
      const isMember = project.members?.some((m) => m.userId === currentUser.id);

      if (!isManager && !isMember) {
        throw new ForbiddenException('Bạn không có quyền truy cập vào thông tin dự án này');
      }
    }

    return project;
  }

  async update(
    id: number,
    updateProjectDto: UpdateProjectDto,
    currentUser: AuthenticatedUser,
  ): Promise<Project> {
    const project = await this.projectRepository.findOne({
      where: { id },
    });

    if (!project) {
      throw new NotFoundException(`Không tìm thấy dự án có mã ID #${id}`);
    }

    // Phân quyền: Chỉ Admin hoặc PM quản lý dự án này mới có quyền sửa
    if (
      currentUser.role !== UserRole.ADMIN &&
      project.managerId !== currentUser.id
    ) {
      throw new ForbiddenException(
        'Chỉ Quản trị viên hoặc Quản lý phụ trách dự án mới có quyền chỉnh sửa',
      );
    }

    const nextStartDate =
      updateProjectDto.startDate !== undefined
        ? updateProjectDto.startDate
        : project.startDate;
    const nextDueDate =
      updateProjectDto.dueDate !== undefined
        ? updateProjectDto.dueDate
        : project.dueDate;

    if (
      nextStartDate &&
      nextDueDate &&
      compareDateStrings(nextStartDate, nextDueDate) > 0
    ) {
      throw new BadRequestException(
        'Ngày bắt đầu không được lớn hơn hạn hoàn thành dự án',
      );
    }

    if (updateProjectDto.name) {
      project.name = updateProjectDto.name.trim();
    }
    if (updateProjectDto.description !== undefined) {
      project.description = updateProjectDto.description?.trim();
    }
    if (updateProjectDto.status) {
      project.status = updateProjectDto.status;
    }
    if (updateProjectDto.startDate !== undefined) {
      project.startDate = updateProjectDto.startDate;
    }
    if (updateProjectDto.dueDate !== undefined) {
      project.dueDate = updateProjectDto.dueDate;
    }

    // Chỉ Admin mới được phân quyền chuyển đổi người quản lý
    if (updateProjectDto.managerId && updateProjectDto.managerId !== project.managerId) {
      if (currentUser.role !== UserRole.ADMIN) {
        throw new ForbiddenException('Chỉ Quản trị viên mới có quyền đổi Quản lý dự án');
      }
      const newManager = await this.userRepository.findOne({
        where: { id: updateProjectDto.managerId, status: UserStatus.ACTIVE },
      });
      if (!newManager) {
        throw new NotFoundException('Người quản lý mới không tồn tại hoặc đã bị khóa');
      }
      project.managerId = updateProjectDto.managerId;

      // Đảm bảo người quản lý mới có mặt trong project_members với vai trò LEAD (nếu không phải Admin)
      if (newManager.role !== UserRole.ADMIN) {
        const existingMember = await this.memberRepository.findOne({
          where: { projectId: id, userId: updateProjectDto.managerId },
        });
        if (existingMember) {
          existingMember.roleInProject = ProjectMemberRole.LEAD;
          await this.memberRepository.save(existingMember);
        } else {
          await this.memberRepository.save({
            projectId: id,
            userId: updateProjectDto.managerId,
            roleInProject: ProjectMemberRole.LEAD,
          });
        }
      }
    }

    await this.projectRepository.save(project);

    // Gửi thông báo cập nhật dự án cho toàn bộ thành viên trong dự án
    const members = await this.memberRepository.find({
      where: { projectId: id },
    });
    for (const member of members) {
      if (member.userId !== currentUser.id) {
        await this.notificationsService.create({
          userId: member.userId,
          title: 'Cập nhật thông tin dự án',
          content: `Thông tin dự án "${project.name}" vừa được cập nhật`,
          type: NotificationType.PROJECT_UPDATED,
          referenceType: ReferenceType.PROJECT,
          referenceId: project.id,
        });
      }
    }

    // Thông báo cập nhật dự án cho các Quản trị viên hệ thống (Admin)
    const activeAdmins = await this.userRepository.find({
      where: { role: UserRole.ADMIN, status: UserStatus.ACTIVE },
      select: { id: true },
    });
    for (const admin of activeAdmins) {
      if (admin.id !== currentUser.id) {
        await this.notificationsService.create({
          userId: admin.id,
          title: 'Cập nhật thông tin dự án',
          content: `Dự án "${project.name}" vừa được cập nhật bởi ${currentUser.fullName}`,
          type: NotificationType.PROJECT_UPDATED,
          referenceType: ReferenceType.PROJECT,
          referenceId: project.id,
        });
      }
    }

    // Ghi vết audit log
    await this.activityLogsService.log({
      userId: currentUser.id,
      projectId: project.id,
      action: ActivityAction.UPDATE,
      entityType: ActivityEntityType.PROJECT,
      entityId: project.id,
      details: `Cập nhật thông tin dự án "${project.name}"`,
    });

    return this.findOne(id, currentUser);
  }

  async remove(id: number, currentUser: AuthenticatedUser): Promise<void> {
    const project = await this.projectRepository.findOne({ where: { id } });
    if (!project) {
      throw new NotFoundException(`Không tìm thấy dự án có mã ID #${id}`);
    }

    // Theo Rule và API spec: Chỉ Admin mới có quyền xóa dự án
    if (currentUser.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Chỉ Quản trị viên hệ thống mới có quyền xóa dự án');
    }

    // Ghi vết audit log trước khi xóa
    await this.activityLogsService.log({
      userId: currentUser.id,
      projectId: project.id,
      action: ActivityAction.DELETE,
      entityType: ActivityEntityType.PROJECT,
      entityId: project.id,
      details: `Xóa dự án "${project.name}" khỏi hệ thống`,
    });

    await this.projectRepository.remove(project);
  }
}
