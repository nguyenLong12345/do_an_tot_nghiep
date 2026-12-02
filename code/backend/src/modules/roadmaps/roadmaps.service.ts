import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Roadmap } from './entities/roadmap.entity';
import { Project } from '../projects/entities/project.entity';
import { ProjectMember } from '../project-members/entities/project-member.entity';
import { CreateRoadmapDto } from './dto/create-roadmap.dto';
import { UpdateRoadmapDto } from './dto/update-roadmap.dto';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import {
  ActivityAction,
  ActivityEntityType,
  UserRole,
} from '../../common/constants/system.constant';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';

@Injectable()
export class RoadmapsService {
  constructor(
    @InjectRepository(Roadmap)
    private readonly roadmapRepository: Repository<Roadmap>,
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
    @InjectRepository(ProjectMember)
    private readonly memberRepository: Repository<ProjectMember>,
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
          'Chỉ Quản lý dự án (PM) hoặc Quản trị viên (Admin) mới có quyền thao tác lộ trình dự án',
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
        'Bạn không có quyền truy cập vào lộ trình của dự án này',
      );
    }

    return project;
  }

  async findByProject(
    projectId: number,
    currentUser: AuthenticatedUser,
  ): Promise<Roadmap[]> {
    await this.checkProjectAccess(projectId, currentUser, false);

    return this.roadmapRepository.find({
      where: { projectId },
      relations: {
        milestones: true,
      },
      order: {
        orderIndex: 'ASC',
        createdAt: 'ASC',
      },
    });
  }

  async create(
    projectId: number,
    dto: CreateRoadmapDto,
    currentUser: AuthenticatedUser,
  ): Promise<Roadmap> {
    await this.checkProjectAccess(projectId, currentUser, true);

    if (dto.startDate && dto.endDate && dto.startDate > dto.endDate) {
      throw new BadRequestException('Ngày bắt đầu không được lớn hơn ngày kết thúc giai đoạn');
    }

    const roadmap = this.roadmapRepository.create({
      ...dto,
      projectId,
      orderIndex: dto.orderIndex ?? 0,
    });

    const saved = await this.roadmapRepository.save(roadmap);

    await this.activityLogsService.log({
      userId: currentUser.id,
      projectId,
      action: ActivityAction.CREATE,
      entityType: ActivityEntityType.ROADMAP,
      entityId: saved.id,
      details: `Tạo mới giai đoạn lộ trình "${saved.title}"`,
    });

    return saved;
  }

  async update(
    id: number,
    dto: UpdateRoadmapDto,
    currentUser: AuthenticatedUser,
  ): Promise<Roadmap> {
    const roadmap = await this.roadmapRepository.findOne({
      where: { id },
    });

    if (!roadmap) {
      throw new NotFoundException(`Không tìm thấy giai đoạn lộ trình có mã ID #${id}`);
    }

    await this.checkProjectAccess(roadmap.projectId, currentUser, true);

    const newStartDate = dto.startDate !== undefined ? dto.startDate : roadmap.startDate;
    const newEndDate = dto.endDate !== undefined ? dto.endDate : roadmap.endDate;

    if (newStartDate && newEndDate && newStartDate > newEndDate) {
      throw new BadRequestException('Ngày bắt đầu không được lớn hơn ngày kết thúc giai đoạn');
    }

    Object.assign(roadmap, dto);
    const updated = await this.roadmapRepository.save(roadmap);

    await this.activityLogsService.log({
      userId: currentUser.id,
      projectId: roadmap.projectId,
      action: ActivityAction.UPDATE,
      entityType: ActivityEntityType.ROADMAP,
      entityId: updated.id,
      details: `Cập nhật giai đoạn lộ trình "${updated.title}"`,
    });

    return updated;
  }

  async remove(id: number, currentUser: AuthenticatedUser): Promise<void> {
    const roadmap = await this.roadmapRepository.findOne({
      where: { id },
    });

    if (!roadmap) {
      throw new NotFoundException(`Không tìm thấy giai đoạn lộ trình có mã ID #${id}`);
    }

    await this.checkProjectAccess(roadmap.projectId, currentUser, true);

    await this.activityLogsService.log({
      userId: currentUser.id,
      projectId: roadmap.projectId,
      action: ActivityAction.DELETE,
      entityType: ActivityEntityType.ROADMAP,
      entityId: id,
      details: `Xóa giai đoạn lộ trình "${roadmap.title}"`,
    });

    await this.roadmapRepository.remove(roadmap);
  }
}
