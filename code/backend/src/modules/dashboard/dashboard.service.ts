import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Project } from '../projects/entities/project.entity';
import { Task } from '../tasks/entities/task.entity';
import { ProjectMember } from '../project-members/entities/project-member.entity';
import { User } from '../users/entities/user.entity';
import { DeadlineExtension } from '../deadline-extensions/entities/deadline-extension.entity';
import { ActivityLog } from '../activity-logs/entities/activity-log.entity';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import {
  ExtensionStatus,
  ProjectMemberRole,
  ProjectStatus,
  TaskPriority,
  TaskStatus,
  UserRole,
  UserStatus,
} from '../../common/constants/system.constant';
import {
  DashboardActivityDto,
  DashboardMetricsDto,
  DashboardOverviewResponseDto,
  DashboardPriorityTaskDto,
  DashboardProjectSummaryDto,
} from './dto/dashboard-overview.dto';
import {
  addDaysToDateString,
  getLocalDateString,
  getLocalStartOfDay,
} from '../../common/utils/date.util';

const DAYS_IN_WEEK = 7;
const MAX_PROJECTS_SUMMARY = 5;
const MAX_PRIORITY_TASKS = 5;
const MAX_RECENT_ACTIVITIES = 6;
const PERCENT_FACTOR = 100;
const PRIORITY_MULTIPLIER = 2;
const DEFAULT_PRIORITY_WEIGHT = 99;

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
    @InjectRepository(Task)
    private readonly taskRepository: Repository<Task>,
    @InjectRepository(ProjectMember)
    private readonly memberRepository: Repository<ProjectMember>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(DeadlineExtension)
    private readonly extensionRepository: Repository<DeadlineExtension>,
    @InjectRepository(ActivityLog)
    private readonly activityLogRepository: Repository<ActivityLog>,
  ) {}

  async getOverview(
    currentUser: AuthenticatedUser,
  ): Promise<DashboardOverviewResponseDto> {
    const today = getLocalDateString();
    const next7Days = addDaysToDateString(today, DAYS_IN_WEEK);

    // 1. Phân quyền và xác định phạm vi dự án truy cập
    let accessibleProjectIds: number[] | null = null;
    let managedProjectIds: number[] = [];

    if (currentUser.role === UserRole.ADMIN) {
      accessibleProjectIds = null;
    } else if (currentUser.role === UserRole.PM) {
      const managed = await this.projectRepository.find({
        where: { managerId: currentUser.id },
        select: { id: true },
      });
      const allMemberships = await this.memberRepository.find({
        where: { userId: currentUser.id },
        select: { projectId: true },
      });
      accessibleProjectIds = Array.from(
        new Set([
          ...managed.map((p) => p.id),
          ...allMemberships.map((m) => m.projectId),
        ]),
      );

      const leadMemberships = await this.memberRepository.find({
        where: { userId: currentUser.id, roleInProject: ProjectMemberRole.LEAD },
        select: { projectId: true },
      });
      managedProjectIds = Array.from(
        new Set([
          ...managed.map((p) => p.id),
          ...leadMemberships.map((m) => m.projectId),
        ]),
      );
    } else {
      const memberMemberships = await this.memberRepository.find({
        where: { userId: currentUser.id },
        select: { projectId: true },
      });
      const assignedTasks = await this.taskRepository.find({
        where: { assigneeId: currentUser.id },
        select: { projectId: true },
      });
      accessibleProjectIds = Array.from(
        new Set([
          ...memberMemberships.map((m) => m.projectId),
          ...assignedTasks.map((t) => t.projectId),
        ]),
      );
    }

    // 2. Thống kê dự án (Projects Count)
    let totalProjects = 0;
    let activeProjects = 0;
    let completedProjects = 0;

    if (currentUser.role === UserRole.ADMIN) {
      totalProjects = await this.projectRepository.count();
      activeProjects = await this.projectRepository.count({
        where: { status: ProjectStatus.IN_PROGRESS },
      });
      completedProjects = await this.projectRepository.count({
        where: { status: ProjectStatus.COMPLETED },
      });
    } else if (accessibleProjectIds && accessibleProjectIds.length > 0) {
      totalProjects = await this.projectRepository.count({
        where: { id: In(accessibleProjectIds) },
      });
      activeProjects = await this.projectRepository.count({
        where: {
          id: In(accessibleProjectIds),
          status: ProjectStatus.IN_PROGRESS,
        },
      });
      completedProjects = await this.projectRepository.count({
        where: {
          id: In(accessibleProjectIds),
          status: ProjectStatus.COMPLETED,
        },
      });
    }

    // 3. Thống kê công việc (Task Metrics & Scoping)
    const taskQb = this.getScopedTaskQuery(currentUser, managedProjectIds);

    const totalTasks = await taskQb.clone().getCount();
    const todoTasks = await taskQb
      .clone()
      .andWhere('task.status = :s', { s: TaskStatus.TODO })
      .getCount();
    const inProgressTasks = await taskQb
      .clone()
      .andWhere('task.status = :s', { s: TaskStatus.IN_PROGRESS })
      .getCount();
    const completedTasks = await taskQb
      .clone()
      .andWhere('task.status = :s', { s: TaskStatus.DONE })
      .getCount();

    const overdueTasks = await taskQb
      .clone()
      .andWhere(
        'task.dueDate IS NOT NULL AND task.dueDate < :today AND task.status != :done',
        { today, done: TaskStatus.DONE },
      )
      .getCount();

    const upcomingDeadlines = await taskQb
      .clone()
      .andWhere(
        'task.dueDate IS NOT NULL AND task.dueDate >= :today AND task.dueDate <= :next7Days AND task.status != :done',
        { today, next7Days, done: TaskStatus.DONE },
      )
      .getCount();

    const todayTasks = await taskQb
      .clone()
      .andWhere(
        'task.dueDate IS NOT NULL AND task.dueDate = :today AND task.status != :done',
        { today, done: TaskStatus.DONE },
      )
      .getCount();

    // Phân bố mức độ ưu tiên
    const lowPriority = await taskQb
      .clone()
      .andWhere('task.priority = :p', { p: TaskPriority.LOW })
      .getCount();
    const mediumPriority = await taskQb
      .clone()
      .andWhere('task.priority = :p', { p: TaskPriority.MEDIUM })
      .getCount();
    const highPriority = await taskQb
      .clone()
      .andWhere('task.priority = :p', { p: TaskPriority.HIGH })
      .getCount();
    const urgentPriority = await taskQb
      .clone()
      .andWhere('task.priority = :p', { p: TaskPriority.URGENT })
      .getCount();

    // 4. Số nhân sự (Admin) & Yêu cầu gia hạn chờ duyệt & Hoạt động hôm nay
    let totalUsers: number | undefined;
    let todayActivities: number | undefined;
    if (currentUser.role === UserRole.ADMIN) {
      totalUsers = await this.userRepository.count({
        where: { status: UserStatus.ACTIVE },
      });
      const startOfToday = getLocalStartOfDay(today);
      todayActivities = await this.activityLogRepository
        .createQueryBuilder('log')
        .where('log.createdAt >= :startOfToday', { startOfToday })
        .getCount();
    }

    let pendingExtensions = 0;
    if (currentUser.role === UserRole.ADMIN) {
      pendingExtensions = await this.extensionRepository.count({
        where: { status: ExtensionStatus.PENDING },
      });
    } else if (currentUser.role === UserRole.PM) {
      if (managedProjectIds.length > 0) {
        pendingExtensions = await this.extensionRepository
          .createQueryBuilder('ext')
          .innerJoin('ext.task', 'task')
          .where('ext.status = :status', { status: ExtensionStatus.PENDING })
          .andWhere('task.projectId IN (:...managedProjectIds)', {
            managedProjectIds,
          })
          .getCount();
      }
    } else {
      pendingExtensions = await this.extensionRepository.count({
        where: {
          requesterId: currentUser.id,
          status: ExtensionStatus.PENDING,
        },
      });
    }

    // 5. Dự án trọng điểm / tiêu biểu (Projects Summary)
    const projectsSummary: DashboardProjectSummaryDto[] = [];
    const canQueryProjects =
      currentUser.role === UserRole.ADMIN ||
      (accessibleProjectIds && accessibleProjectIds.length > 0);

    if (canQueryProjects) {
      const projQb = this.projectRepository
        .createQueryBuilder('project')
        .leftJoinAndSelect('project.manager', 'manager')
        .leftJoinAndSelect('project.members', 'members');

      if (currentUser.role !== UserRole.ADMIN && accessibleProjectIds) {
        projQb.where('project.id IN (:...accessibleProjectIds)', {
          accessibleProjectIds,
        });
      }

      projQb.orderBy('project.updatedAt', 'DESC').take(MAX_PROJECTS_SUMMARY);
      const topProjects = await projQb.getMany();

      if (topProjects.length > 0) {
        const pIds = topProjects.map((p) => p.id);
        const taskStats = await this.taskRepository
          .createQueryBuilder('task')
          .select('task.projectId', 'projectId')
          .addSelect('COUNT(task.id)', 'total')
          .addSelect(
            `SUM(CASE WHEN task.status = '${TaskStatus.DONE}' THEN 1 ELSE 0 END)`,
            'completed',
          )
          .where('task.projectId IN (:...pIds)', { pIds })
          .groupBy('task.projectId')
          .getRawMany<{ projectId: string; total: string; completed: string }>();

        const taskStatMap = new Map<number, { total: number; completed: number }>();
        for (const stat of taskStats) {
          const rawObj = stat as Record<string, unknown>;
          const rawId =
            stat.projectId ??
            rawObj.projectid ??
            rawObj.project_id ??
            rawObj.task_project_id;
          const pId = Number(rawId);
          if (!isNaN(pId)) {
            taskStatMap.set(pId, {
              total: Number(stat.total ?? rawObj.TOTAL ?? 0),
              completed: Number(stat.completed ?? rawObj.COMPLETED ?? 0),
            });
          }
        }

        for (const p of topProjects) {
          const stat = taskStatMap.get(p.id) || { total: 0, completed: 0 };
          const progress =
            stat.total > 0
              ? Math.round((stat.completed / stat.total) * PERCENT_FACTOR)
              : 0;

          projectsSummary.push({
            id: p.id,
            name: p.name,
            code: p.name,
            status: p.status,
            startDate: p.startDate ?? undefined,
            dueDate: p.dueDate ?? undefined,
            manager: p.manager
              ? {
                  id: p.manager.id,
                  fullName: p.manager.fullName,
                  avatarUrl: p.manager.avatarUrl,
                }
              : undefined,
            totalTasks: stat.total,
            completedTasks: stat.completed,
            progress,
            memberCount: p.members ? p.members.length : 0,
          });
        }
      }
    }

    // 6. Nhiệm vụ cần ưu tiên xử lý (Priority Tasks)
    const rawPriorityTasks = await this.getScopedTaskQuery(
      currentUser,
      managedProjectIds,
    )
      .leftJoinAndSelect('task.project', 'project')
      .leftJoinAndSelect('task.assignees', 'assignees')
      .leftJoinAndSelect('task.assignee', 'assignee')
      .andWhere('task.status != :doneStatus', { doneStatus: TaskStatus.DONE })
      .orderBy('task.dueDate', 'ASC')
      .addOrderBy('task.createdAt', 'DESC')
      .take(MAX_PRIORITY_TASKS * PRIORITY_MULTIPLIER)
      .getMany();

    const priorityWeight: Record<TaskPriority, number> = {
      [TaskPriority.URGENT]: 1,
      [TaskPriority.HIGH]: 2,
      [TaskPriority.MEDIUM]: 3,
      [TaskPriority.LOW]: 4,
    };

    rawPriorityTasks.sort((a, b) => {
      const aOverdue = Boolean(a.dueDate && a.dueDate < today);
      const bOverdue = Boolean(b.dueDate && b.dueDate < today);
      if (aOverdue && !bOverdue) return -1;
      if (!aOverdue && bOverdue) return 1;

      const aWeight = priorityWeight[a.priority] || DEFAULT_PRIORITY_WEIGHT;
      const bWeight = priorityWeight[b.priority] || DEFAULT_PRIORITY_WEIGHT;
      if (aWeight !== bWeight) return aWeight - bWeight;

      if (a.dueDate && b.dueDate) {
        return a.dueDate.localeCompare(b.dueDate);
      }
      return 0;
    });

    const topPriorityTasks = rawPriorityTasks.slice(0, MAX_PRIORITY_TASKS);

    const priorityTasks: DashboardPriorityTaskDto[] = topPriorityTasks.map(
      (t) => {
        const isOverdue = Boolean(t.dueDate && t.dueDate < today);
        const allAssignees =
          t.assignees && t.assignees.length > 0
            ? t.assignees
            : t.assignee
              ? [t.assignee]
              : [];

        return {
          id: t.id,
          title: t.title,
          priority: t.priority,
          status: t.status,
          dueDate: t.dueDate || undefined,
          isOverdue,
          project: {
            id: t.project?.id || t.projectId,
            name: t.project?.name || 'Dự án',
            code: t.project?.name || '',
          },
          assignees: allAssignees.map((a) => ({
            id: a.id,
            fullName: a.fullName,
            avatarUrl: a.avatarUrl,
          })),
        };
      },
    );

    // 7. Hoạt động gần đây (Recent Activities)
    const logQb = this.activityLogRepository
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
      if (!accessibleProjectIds || accessibleProjectIds.length === 0) {
        logQb.where('1 = 0');
      } else {
        logQb.where('log.projectId IN (:...accessibleProjectIds)', {
          accessibleProjectIds,
        });
      }
    }

    logQb.orderBy('log.createdAt', 'DESC').take(MAX_RECENT_ACTIVITIES);
    const recentLogs = await logQb.getMany();

    const recentActivities: DashboardActivityDto[] = recentLogs.map((log) => ({
      id: log.id,
      action: log.action,
      entityType: log.entityType,
      entityId: log.entityId,
      details: log.details,
      createdAt: log.createdAt,
      user: log.user
        ? {
            id: log.user.id,
            fullName: log.user.fullName,
            avatarUrl: log.user.avatarUrl,
            role: log.user.role,
          }
        : {
            id: log.userId || 0,
            fullName: 'Người dùng',
            avatarUrl: undefined,
            role: 'MEMBER',
          },
      project: log.project
        ? {
            id: log.project.id,
            name: log.project.name,
            code: log.project.name,
          }
        : null,
    }));

    const metrics: DashboardMetricsDto = {
      totalProjects,
      activeProjects,
      completedProjects,
      totalTasks,
      todoTasks,
      inProgressTasks,
      completedTasks,
      overdueTasks,
      upcomingDeadlines,
      todayTasks,
      ...(currentUser.role === UserRole.ADMIN
        ? { totalUsers, todayActivities }
        : {}),
      pendingExtensions,
    };

    return {
      role: currentUser.role,
      metrics,
      taskDistribution: {
        byStatus: {
          todo: todoTasks,
          inProgress: inProgressTasks,
          done: completedTasks,
        },
        byPriority: {
          low: lowPriority,
          medium: mediumPriority,
          high: highPriority,
          urgent: urgentPriority,
        },
      },
      projectsSummary,
      priorityTasks,
      recentActivities,
    };
  }

  private getScopedTaskQuery(
    currentUser: AuthenticatedUser,
    managedProjectIds: number[],
  ) {
    const qb = this.taskRepository.createQueryBuilder('task');

    if (currentUser.role === UserRole.ADMIN) {
      return qb;
    }

    if (currentUser.role === UserRole.PM) {
      if (managedProjectIds.length === 0) {
        qb.where(
          '(task.assigneeId = :userId OR EXISTS (SELECT 1 FROM task_assignees ta WHERE ta.task_id = task.id AND ta.user_id = :userId))',
          { userId: currentUser.id },
        );
        return qb;
      }
      qb.where(
        '(task.projectId IN (:...managedProjectIds) OR task.assigneeId = :userId OR EXISTS (SELECT 1 FROM task_assignees ta WHERE ta.task_id = task.id AND ta.user_id = :userId))',
        {
          managedProjectIds,
          userId: currentUser.id,
        },
      );
      return qb;
    }

    // MEMBER
    qb.where(
      '(task.assigneeId = :userId OR EXISTS (SELECT 1 FROM task_assignees ta WHERE ta.task_id = task.id AND ta.user_id = :userId))',
      { userId: currentUser.id },
    );

    return qb;
  }
}
