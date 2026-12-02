import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Milestone } from './entities/milestone.entity';
import { Project } from '../projects/entities/project.entity';
import { ProjectMember } from '../project-members/entities/project-member.entity';
import { Roadmap } from '../roadmaps/entities/roadmap.entity';
import { CreateMilestoneDto } from './dto/create-milestone.dto';
import { UpdateMilestoneDto } from './dto/update-milestone.dto';
import { QueryMilestoneDto } from './dto/query-milestone.dto';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import {
  ActivityAction,
  ActivityEntityType,
  MilestoneStatus,
  TaskStatus,
  UserRole,
} from '../../common/constants/system.constant';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';

const PERCENT_MULTIPLIER = 100;

export interface MilestoneWithProgress extends Milestone {
  totalTasks: number;
  doneTasks: number;
  progressPercentage: number;
}

@Injectable()
export class MilestonesService {
  constructor(
    @InjectRepository(Milestone)
    private readonly milestoneRepository: Repository<Milestone>,
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
    @InjectRepository(ProjectMember)
    private readonly memberRepository: Repository<ProjectMember>,
    @InjectRepository(Roadmap)
    private readonly roadmapRepository: Repository<Roadmap>,
    private readonly activityLogsService: ActivityLogsService,
  ) {}

  private async checkProjectAccess(
    projectId: number,
    currentUser: AuthenticatedUser,
    requireManager = false,
  ): Promise<Project> {
    const project = await this.projectRepository.findOne({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException(`Không tìm thấy dự án có mã ID #${projectId}`);
    }

    const isAdmin = currentUser.role === UserRole.ADMIN;
    const isManager = project.managerId === currentUser.id;

    if (requireManager) {
      if (!isAdmin && !isManager) {
        throw new ForbiddenException(
          'Chỉ Quản lý dự án (PM) hoặc Quản trị viên (Admin) mới có quyền thao tác cột mốc dự án',
        );
      }
      return project;
    }

    if (isAdmin || isManager) {
      return project;
    }

    const isMember = await this.memberRepository.findOne({
      where: { projectId, userId: currentUser.id },
    });

    if (!isMember) {
      throw new ForbiddenException(
        'Bạn không có quyền truy cập vào danh sách cột mốc của dự án này',
      );
    }

    return project;
  }

  async findByProject(
    projectId: number,
    query: QueryMilestoneDto,
    currentUser: AuthenticatedUser,
  ): Promise<MilestoneWithProgress[]> {
    await this.checkProjectAccess(projectId, currentUser, false);

    const queryBuilder = this.milestoneRepository
      .createQueryBuilder('milestone')
      .leftJoinAndSelect('milestone.roadmap', 'roadmap')
      .leftJoinAndSelect('milestone.tasks', 'tasks')
      .leftJoinAndSelect('tasks.assignees', 'assignees')
      .leftJoinAndSelect('tasks.assignee', 'assignee')
      .where('milestone.projectId = :projectId', { projectId });

    if (query.roadmapId) {
      queryBuilder.andWhere('milestone.roadmapId = :roadmapId', {
        roadmapId: query.roadmapId,
      });
    }

    if (query.status) {
      queryBuilder.andWhere('milestone.status = :status', {
        status: query.status,
      });
    }

    const milestones = await queryBuilder
      .orderBy('milestone.dueDate', 'ASC')
      .addOrderBy('tasks.dueDate', 'ASC')
      .getMany();

    return milestones.map((m) => {
      const taskList = m.tasks || [];
      const totalTasks = taskList.length;
      const doneTasks = taskList.filter((t) => t.status === TaskStatus.DONE).length;
      const progressPercentage =
        totalTasks > 0
          ? Math.round((doneTasks / totalTasks) * PERCENT_MULTIPLIER)
          : 0;

      return {
        ...m,
        totalTasks,
        doneTasks,
        progressPercentage,
      };
    });
  }

  async create(
    projectId: number,
    dto: CreateMilestoneDto,
    currentUser: AuthenticatedUser,
  ): Promise<Milestone> {
    await this.checkProjectAccess(projectId, currentUser, true);

    if (dto.roadmapId) {
      const roadmap = await this.roadmapRepository.findOne({
        where: { id: dto.roadmapId, projectId },
      });
      if (!roadmap) {
        throw new BadRequestException(
          `Giai đoạn lộ trình #${dto.roadmapId} không thuộc dự án này`,
        );
      }
    }

    const milestone = this.milestoneRepository.create({
      ...dto,
      projectId,
      status: dto.status ?? MilestoneStatus.PENDING,
    });

    const saved = await this.milestoneRepository.save(milestone);

    await this.activityLogsService.log({
      userId: currentUser.id,
      projectId,
      action: ActivityAction.CREATE,
      entityType: ActivityEntityType.MILESTONE,
      entityId: saved.id,
      details: `Tạo mới cột mốc "${saved.title}"`,
    });

    return saved;
  }

  async update(
    id: number,
    dto: UpdateMilestoneDto,
    currentUser: AuthenticatedUser,
  ): Promise<Milestone> {
    const milestone = await this.milestoneRepository.findOne({
      where: { id },
    });

    if (!milestone) {
      throw new NotFoundException(`Không tìm thấy cột mốc có mã ID #${id}`);
    }

    await this.checkProjectAccess(milestone.projectId, currentUser, true);

    if (dto.roadmapId) {
      const roadmap = await this.roadmapRepository.findOne({
        where: { id: dto.roadmapId, projectId: milestone.projectId },
      });
      if (!roadmap) {
        throw new BadRequestException(
          `Giai đoạn lộ trình #${dto.roadmapId} không thuộc dự án này`,
        );
      }
    }

    Object.assign(milestone, dto);
    const updated = await this.milestoneRepository.save(milestone);

    await this.activityLogsService.log({
      userId: currentUser.id,
      projectId: milestone.projectId,
      action: ActivityAction.UPDATE,
      entityType: ActivityEntityType.MILESTONE,
      entityId: updated.id,
      details: `Cập nhật cột mốc "${updated.title}"`,
    });

    return updated;
  }

  async remove(id: number, currentUser: AuthenticatedUser): Promise<void> {
    const milestone = await this.milestoneRepository.findOne({
      where: { id },
    });

    if (!milestone) {
      throw new NotFoundException(`Không tìm thấy cột mốc có mã ID #${id}`);
    }

    await this.checkProjectAccess(milestone.projectId, currentUser, true);

    await this.activityLogsService.log({
      userId: currentUser.id,
      projectId: milestone.projectId,
      action: ActivityAction.DELETE,
      entityType: ActivityEntityType.MILESTONE,
      entityId: id,
      details: `Xóa cột mốc "${milestone.title}"`,
    });

    await this.milestoneRepository.remove(milestone);
  }
}
