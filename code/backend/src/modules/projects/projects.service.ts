import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  Logger,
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
  ProjectMemberRole,
  ProjectStatus,
  SYSTEM_CONSTANTS,
  UserRole,
  UserStatus,
} from '../../common/constants/system.constant';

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
  private readonly logger = new Logger(ProjectsService.name);

  constructor(
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
    @InjectRepository(ProjectMember)
    private readonly memberRepository: Repository<ProjectMember>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly dataSource: DataSource,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.seedInitialProjects();
  }

  private async seedInitialProjects(): Promise<void> {
    const count = await this.projectRepository.count();
    if (count === 0) {
      this.logger.log('Cơ sở dữ liệu dự án trống. Đang khởi tạo dữ liệu dự án mẫu...');
      const pmUser = await this.userRepository.findOne({ where: { role: UserRole.PM } });
      const memberUser = await this.userRepository.findOne({ where: { role: UserRole.MEMBER } });

      if (pmUser) {
        await this.dataSource.transaction(async (manager) => {
          const project1 = manager.create(Project, {
            name: 'Hệ thống Quản lý Nguồn lực Doanh nghiệp (ERP)',
            code: 'PRJ-ERP-2026',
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
            code: 'PRJ-CRM-2026',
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
        this.logger.log('Khởi tạo thành công 2 dự án mẫu ban đầu.');
      }
    }
  }

  async create(
    createProjectDto: CreateProjectDto,
    currentUser: AuthenticatedUser,
  ): Promise<Project> {
    const existingProject = await this.projectRepository.findOne({
      where: { code: createProjectDto.code.trim().toUpperCase() },
    });

    if (existingProject) {
      throw new ConflictException(
        `Mã dự án "${createProjectDto.code}" đã tồn tại trên hệ thống`,
      );
    }

    let managerId = currentUser.id;
    if (currentUser.role === UserRole.ADMIN && createProjectDto.managerId) {
      managerId = createProjectDto.managerId;
    } else if (currentUser.role === UserRole.PM) {
      managerId = currentUser.id;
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
        code: createProjectDto.code.trim().toUpperCase(),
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
      .leftJoinAndSelect('project.members', 'members');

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

    // Tìm kiếm theo tên hoặc mã dự án
    if (query.search && query.search.trim()) {
      const searchKeyword = `%${query.search.trim()}%`;
      queryBuilder.andWhere(
        '(project.name LIKE :searchKeyword OR project.code LIKE :searchKeyword)',
        { searchKeyword },
      );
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

    // Kiểm tra trùng mã code nếu đổi code
    if (
      updateProjectDto.code &&
      updateProjectDto.code.trim().toUpperCase() !== project.code
    ) {
      const existingCode = await this.projectRepository.findOne({
        where: { code: updateProjectDto.code.trim().toUpperCase() },
      });
      if (existingCode) {
        throw new ConflictException(
          `Mã dự án "${updateProjectDto.code}" đã được sử dụng`,
        );
      }
      project.code = updateProjectDto.code.trim().toUpperCase();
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

    await this.projectRepository.remove(project);
  }
}
