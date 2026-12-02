import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ActivityLog } from './entities/activity-log.entity';
import { CreateActivityLogDto } from './dto/create-activity-log.dto';
import { QueryActivityLogDto } from './dto/query-activity-log.dto';
import { Project } from '../projects/entities/project.entity';
import { ProjectMember } from '../project-members/entities/project-member.entity';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import {
  ActivityAction,
  ActivityEntityType,
  UserRole,
} from '../../common/constants/system.constant';
import { getLocalEndOfDay, getLocalStartOfDay } from '../../common/utils/date.util';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;

@Injectable()
export class ActivityLogsService implements OnApplicationBootstrap {
  private readonly logger = new Logger(ActivityLogsService.name);

  constructor(
    @InjectRepository(ActivityLog)
    private readonly activityLogRepository: Repository<ActivityLog>,
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
    @InjectRepository(ProjectMember)
    private readonly projectMemberRepository: Repository<ProjectMember>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      await this.activityLogRepository
        .createQueryBuilder()
        .update(ActivityLog)
        .set({
          entityType: ActivityEntityType.SYSTEM,
          action: ActivityAction.BROADCAST,
        })
        .where("details LIKE :pattern AND (entityType = 'USER' OR action = 'CREATE')", {
          pattern: '%Phát thông báo%',
        })
        .execute();
    } catch (err) {
      this.logger.warn(`Không thể cập nhật activity log cũ: ${(err as Error).message}`);
    }
  }

  /**
   * Ghi vết kiểm toán (Audit Trail) cho một hành động hệ thống.
   * Được bọc try-catch an toàn để đảm bảo lỗi ghi vết không làm gián đoạn luồng nghiệp vụ chính.
   */
  async log(dto: CreateActivityLogDto): Promise<ActivityLog | null> {
    try {
      const logEntry = this.activityLogRepository.create({
        userId: dto.userId,
        projectId: dto.projectId,
        action: dto.action,
        entityType: dto.entityType,
        entityId: dto.entityId,
        details: dto.details,
        ipAddress: dto.ipAddress,
      });

      return await this.activityLogRepository.save(logEntry);
    } catch (error) {
      this.logger.error(
        `Không thể lưu activity log: ${(error as Error).message}`,
        (error as Error).stack,
      );
      return null;
    }
  }

  /**
   * Lấy lịch sử hoạt động của một dự án cụ thể với kiểm tra phân quyền truy cập
   */
  async findByProject(
    projectId: number,
    currentUser: AuthenticatedUser,
    query: QueryActivityLogDto,
  ) {
    const project = await this.projectRepository.findOne({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException('Không tìm thấy dự án tương ứng');
    }

    // Kiểm tra quyền truy cập dự án
    if (currentUser.role !== UserRole.ADMIN && project.managerId !== currentUser.id) {
      const isMember = await this.projectMemberRepository.findOne({
        where: { projectId, userId: currentUser.id },
      });
      if (!isMember) {
        throw new ForbiddenException('Bạn không có quyền xem nhật ký hoạt động của dự án này');
      }
    }

    const page = query.page || DEFAULT_PAGE;
    const limit = query.limit || DEFAULT_LIMIT;
    const skip = (page - 1) * limit;

    const qb = this.activityLogRepository
      .createQueryBuilder('log')
      .leftJoin('log.user', 'user')
      .leftJoin('log.project', 'project')
      .addSelect([
        'user.id',
        'user.fullName',
        'user.email',
        'user.avatarUrl',
        'user.role',
      ])
      .addSelect(['project.id', 'project.name'])
      .where('log.projectId = :projectId', { projectId });

    if (query.userId) {
      qb.andWhere('log.userId = :userId', { userId: query.userId });
    }

    if (query.action) {
      qb.andWhere('log.action = :action', { action: query.action });
    }

    if (query.entityType) {
      qb.andWhere('log.entityType = :entityType', {
        entityType: query.entityType,
      });
    }

    if (query.search && query.search.trim()) {
      qb.andWhere(
        '(log.details LIKE :search OR user.fullName LIKE :search OR project.name LIKE :search)',
        {
          search: `%${query.search.trim()}%`,
        },
      );
    }

    if (query.startDate) {
      const start = query.startDate.includes('T')
        ? new Date(query.startDate)
        : getLocalStartOfDay(query.startDate);
      qb.andWhere('log.createdAt >= :startDate', { startDate: start });
    }

    if (query.endDate) {
      const end = query.endDate.includes('T')
        ? new Date(query.endDate)
        : getLocalEndOfDay(query.endDate);
      qb.andWhere('log.createdAt <= :endDate', { endDate: end });
    }

    qb.orderBy('log.createdAt', 'DESC').skip(skip).take(limit);

    const [items, total] = await qb.getManyAndCount();

    return {
      items,
      total,
      page,
      limit,
    };
  }

  /**
   * Lấy danh sách lịch sử hoạt động hệ thống theo quyền hạn người dùng
   */
  async findAll(currentUser: AuthenticatedUser, query: QueryActivityLogDto) {
    const page = query.page || DEFAULT_PAGE;
    const limit = query.limit || DEFAULT_LIMIT;
    const skip = (page - 1) * limit;

    const qb = this.activityLogRepository
      .createQueryBuilder('log')
      .leftJoin('log.user', 'user')
      .leftJoin('log.project', 'project')
      .addSelect([
        'user.id',
        'user.fullName',
        'user.email',
        'user.avatarUrl',
        'user.role',
      ])
      .addSelect(['project.id', 'project.name']);

    if (currentUser.role !== UserRole.ADMIN) {
      // PM và Member chỉ xem được log thuộc các dự án họ quản lý hoặc tham gia
      const memberProjects = await this.projectMemberRepository.find({
        where: { userId: currentUser.id },
        select: { projectId: true },
      });
      const memberProjectIds = memberProjects.map((m) => m.projectId);

      const managedProjects = await this.projectRepository.find({
        where: { managerId: currentUser.id },
        select: { id: true },
      });
      const managedProjectIds = managedProjects.map((p) => p.id);

      const accessibleProjectIds = Array.from(
        new Set([...memberProjectIds, ...managedProjectIds]),
      );

      if (accessibleProjectIds.length === 0) {
        return { items: [], total: 0, page, limit };
      }

      qb.where('log.projectId IN (:...accessibleProjectIds)', {
        accessibleProjectIds,
      });
    } else if (query.scope) {
      if (query.scope === 'USER') {
        qb.andWhere(
          'log.entityType = :scopeUser AND log.action != :broadcastAction AND (log.details NOT LIKE :broadcastPattern OR log.details IS NULL)',
          {
            scopeUser: ActivityEntityType.USER,
            broadcastAction: ActivityAction.BROADCAST,
            broadcastPattern: '%Phát thông báo%',
          },
        );
      } else if (query.scope === 'SECURITY') {
        qb.andWhere('(log.entityType = :scopeAuth OR log.action = :scopeLogin)', {
          scopeAuth: ActivityEntityType.AUTH,
          scopeLogin: ActivityAction.LOGIN,
        });
      } else if (query.scope === 'SYSTEM') {
        qb.andWhere(
          '(log.entityType = :scopeSystem OR log.action = :broadcastAction OR log.details LIKE :broadcastPattern)',
          {
            scopeSystem: ActivityEntityType.SYSTEM,
            broadcastAction: ActivityAction.BROADCAST,
            broadcastPattern: '%Phát thông báo%',
          },
        );
      } else if (query.scope === 'PROJECT') {
        qb.andWhere('log.projectId IS NOT NULL');
      }
    }

    if (query.projectId) {
      qb.andWhere('log.projectId = :projectId', { projectId: query.projectId });
    }

    if (query.userId) {
      qb.andWhere('log.userId = :userId', { userId: query.userId });
    }

    if (query.action) {
      qb.andWhere('log.action = :action', { action: query.action });
    }

    if (query.entityType) {
      qb.andWhere('log.entityType = :entityType', {
        entityType: query.entityType,
      });
    }

    if (query.search && query.search.trim()) {
      qb.andWhere(
        '(log.details LIKE :search OR user.fullName LIKE :search OR project.name LIKE :search)',
        {
          search: `%${query.search.trim()}%`,
        },
      );
    }

    if (query.startDate) {
      const start = query.startDate.includes('T')
        ? new Date(query.startDate)
        : getLocalStartOfDay(query.startDate);
      qb.andWhere('log.createdAt >= :startDate', { startDate: start });
    }

    if (query.endDate) {
      const end = query.endDate.includes('T')
        ? new Date(query.endDate)
        : getLocalEndOfDay(query.endDate);
      qb.andWhere('log.createdAt <= :endDate', { endDate: end });
    }

    qb.orderBy('log.createdAt', 'DESC').skip(skip).take(limit);

    const [items, total] = await qb.getManyAndCount();

    return {
      items,
      total,
      page,
      limit,
    };
  }
}
