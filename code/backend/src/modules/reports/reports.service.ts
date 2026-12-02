import {
  Injectable,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Project } from '../projects/entities/project.entity';
import { Task } from '../tasks/entities/task.entity';
import { User } from '../users/entities/user.entity';
import { ProjectMember } from '../project-members/entities/project-member.entity';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import {
  ProjectStatus,
  TaskStatus,
  UserRole,
} from '../../common/constants/system.constant';
import { QueryReportDto } from './dto/query-report.dto';
import {
  ReportSummaryDto,
  TaskDistributionDto,
  MemberPerformanceItemDto,
  ProjectProgressItemDto,
  CompletionTrendItemDto,
  DonutStatusItemDto,
} from './dto/report-response.dto';
import {
  addDaysToDateString,
  getLocalDateString,
  getLocalEndOfDay,
  getLocalStartOfDay,
  getLocalYearMonth,
} from '../../common/utils/date.util';

const ISO_DATE_LENGTH = 10;
const DAY_START_INDEX = 8;
const MONTH_START_INDEX = 5;
const MONTH_END_INDEX = 7;
const MONTHS_IN_YEAR = 12;
const PERCENT_FACTOR = 100;
const MAX_OVERDUE_TASKS_REPORT = 20;
const DEFAULT_TREND_DAYS = 30;
const MS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;
const MS_PER_DAY =
  MS_PER_SECOND * SECONDS_PER_MINUTE * MINUTES_PER_HOUR * HOURS_PER_DAY;
const MAX_DAILY_TREND_SPAN_DAYS = 31;
const PAD_LENGTH_TWO = 2;
const YEAR_SHORT_SLICE = -2;
const OVERDUE_THRESHOLD_CRITICAL = 2;
const MAX_IN_PROGRESS_TASKS_THRESHOLD = 5;
const COMPLETION_RATE_EXCELLENT = 80;
const COMPLETION_RATE_GOOD = 50;

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
    @InjectRepository(Task)
    private readonly taskRepository: Repository<Task>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(ProjectMember)
    private readonly memberRepository: Repository<ProjectMember>,
  ) {}

  /**
   * Xác định danh sách ID các dự án người dùng có quyền xem báo cáo
   * Tuân thủ phân quyền:
   * - ADMIN: Xem toàn bộ hệ thống, hỗ trợ lọc theo managerId, projectStatus, projectId
   * - PM: Chỉ xem các dự án do chính PM quản lý (managerId = currentUser.id), chặn dự án khác
   */
  private async getAccessibleProjectIds(
    currentUser: AuthenticatedUser,
    query: QueryReportDto,
  ): Promise<number[]> {
    const qb = this.projectRepository
      .createQueryBuilder('project')
      .select('project.id', 'id');

    if (currentUser.role === UserRole.ADMIN) {
      if (query.projectId) {
        qb.andWhere('project.id = :projectId', { projectId: query.projectId });
      }
      if (query.managerId) {
        qb.andWhere('project.managerId = :managerId', {
          managerId: query.managerId,
        });
      }
      if (query.projectStatus) {
        qb.andWhere('project.status = :status', {
          status: query.projectStatus,
        });
      }

      const rows = await qb.getRawMany<{ id: number }>();
      return rows.map((r) => r.id);
    }

    // Role PM: Chỉ cho phép các dự án do chính PM này làm Manager
    qb.where('project.managerId = :pmId', { pmId: currentUser.id });

    if (query.projectId) {
      // Kiểm tra xem projectId này có thuộc quyền quản lý của PM hay không
      const checkProject = await this.projectRepository.findOne({
        where: { id: query.projectId, managerId: currentUser.id },
        select: { id: true },
      });

      if (!checkProject) {
        throw new ForbiddenException(
          'Bạn không có quyền truy cập báo cáo của dự án này',
        );
      }

      qb.andWhere('project.id = :projectId', { projectId: query.projectId });
    }

    if (query.projectStatus) {
      qb.andWhere('project.status = :status', { status: query.projectStatus });
    }

    const rows = await qb.getRawMany<{ id: number }>();
    return rows.map((r) => r.id);
  }

  /**
   * 1. Báo cáo tổng hợp số liệu (Summary)
   */
  async getSummary(
    query: QueryReportDto,
    currentUser: AuthenticatedUser,
  ): Promise<ReportSummaryDto> {
    const projectIds = await this.getAccessibleProjectIds(currentUser, query);

    if (projectIds.length === 0) {
      return {
        totalProjects: 0,
        activeProjects: 0,
        completedProjects: 0,
        planningProjects: 0,
        totalTasks: 0,
        completedTasks: 0,
        inProgressTasks: 0,
        todoTasks: 0,
        overdueTasks: 0,
        completionRate: 0,
        onTimeRate: 0,
      };
    }

    // Thống kê dự án
    const projects = await this.projectRepository.find({
      where: { id: In(projectIds) },
    });

    const totalProjects = projects.length;
    const activeProjects = projects.filter(
      (p) => p.status === ProjectStatus.IN_PROGRESS,
    ).length;
    const completedProjects = projects.filter(
      (p) => p.status === ProjectStatus.COMPLETED,
    ).length;
    const planningProjects = projects.filter(
      (p) => p.status === ProjectStatus.PLANNING,
    ).length;

    // Thống kê task
    const taskQb = this.taskRepository
      .createQueryBuilder('task')
      .where('task.projectId IN (:...projectIds)', { projectIds });

    if (query.startDate) {
      taskQb.andWhere('task.createdAt >= :startDate', {
        startDate: getLocalStartOfDay(query.startDate),
      });
    }
    if (query.endDate) {
      taskQb.andWhere('task.createdAt <= :endDate', {
        endDate: getLocalEndOfDay(query.endDate),
      });
    }

    const tasks = await taskQb.getMany();
    const today = getLocalDateString();

    const totalTasks = tasks.length;
    let completedTasks = 0;
    let inProgressTasks = 0;
    let todoTasks = 0;
    let overdueTasks = 0;
    let onTimeCompletedTasks = 0;

    for (const task of tasks) {
      if (task.status === TaskStatus.DONE) {
        completedTasks++;
        if (task.dueDate) {
          const completedDateStr = getLocalDateString(
            task.completedAt || task.updatedAt,
          );
          if (completedDateStr <= task.dueDate) {
            onTimeCompletedTasks++;
          }
        } else {
          onTimeCompletedTasks++;
        }
      } else {
        if (task.status === TaskStatus.IN_PROGRESS) inProgressTasks++;
        if (task.status === TaskStatus.TODO) todoTasks++;
        if (task.dueDate && task.dueDate < today) {
          overdueTasks++;
        }
      }
    }

    const completionRate =
      totalTasks > 0
        ? Math.round((completedTasks / totalTasks) * PERCENT_FACTOR)
        : 0;

    const onTimeRate =
      completedTasks > 0
        ? Math.round((onTimeCompletedTasks / completedTasks) * PERCENT_FACTOR)
        : 0;

    return {
      totalProjects,
      activeProjects,
      completedProjects,
      planningProjects,
      totalTasks,
      completedTasks,
      inProgressTasks,
      todoTasks,
      overdueTasks,
      completionRate,
      onTimeRate,
    };
  }

  /**
   * 2. Phân bố công việc (Task Distribution & Donut Chart Breakdown)
   */
  async getTaskDistribution(
    query: QueryReportDto,
    currentUser: AuthenticatedUser,
  ): Promise<TaskDistributionDto> {
    const projectIds = await this.getAccessibleProjectIds(currentUser, query);

    if (projectIds.length === 0) {
      return {
        byStatus: { TODO: 0, IN_PROGRESS: 0, DONE: 0 },
        donutData: [
          { name: 'Đã hoàn thành', key: 'DONE', value: 0, percent: 0, color: '#16a34a' },
          { name: 'Đang thực hiện', key: 'IN_PROGRESS', value: 0, percent: 0, color: '#2563eb' },
          { name: 'Chưa bắt đầu', key: 'TODO', value: 0, percent: 0, color: '#94a3b8' },
          { name: 'Quá hạn', key: 'OVERDUE', value: 0, percent: 0, color: '#ef4444' },
        ],
        byPriority: { LOW: 0, MEDIUM: 0, HIGH: 0, URGENT: 0 },
        overdueTasksList: [],
      };
    }

    const taskQb = this.taskRepository
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.project', 'project')
      .leftJoinAndSelect('task.assignee', 'assignee')
      .where('task.projectId IN (:...projectIds)', { projectIds });

    if (query.startDate) {
      taskQb.andWhere('task.createdAt >= :startDate', {
        startDate: getLocalStartOfDay(query.startDate),
      });
    }
    if (query.endDate) {
      taskQb.andWhere('task.createdAt <= :endDate', {
        endDate: getLocalEndOfDay(query.endDate),
      });
    }

    const tasks = await taskQb.getMany();
    const today = getLocalDateString();

    const byStatus = {
      TODO: 0,
      IN_PROGRESS: 0,
      DONE: 0,
    };

    const byPriority = {
      LOW: 0,
      MEDIUM: 0,
      HIGH: 0,
      URGENT: 0,
    };

    let doneCount = 0;
    let inProgressOnTrackCount = 0;
    let todoOnTrackCount = 0;
    let overdueCount = 0;

    const overdueTasksList: TaskDistributionDto['overdueTasksList'] = [];

    for (const task of tasks) {
      // By Status
      if (task.status in byStatus) {
        byStatus[task.status as keyof typeof byStatus]++;
      }

      // By Priority
      if (task.priority in byPriority) {
        byPriority[task.priority as keyof typeof byPriority]++;
      }

      // Donut Breakdown: Done, In Progress on track, Todo on track, Overdue
      if (task.status === TaskStatus.DONE) {
        doneCount++;
      } else if (task.dueDate && task.dueDate < today) {
        overdueCount++;
        overdueTasksList.push({
          id: task.id,
          title: task.title,
          projectId: task.projectId,
          projectName: task.project?.name || '',
          dueDate: task.dueDate,
          priority: task.priority,
          status: task.status,
          assigneeName: task.assignee?.fullName,
          assigneeAvatar: task.assignee?.avatarUrl,
        });
      } else if (task.status === TaskStatus.IN_PROGRESS) {
        inProgressOnTrackCount++;
      } else {
        todoOnTrackCount++;
      }
    }

    // Sort overdue tasks: oldest due date first
    overdueTasksList.sort((a, b) => {
      if (a.dueDate && b.dueDate) {
        return a.dueDate.localeCompare(b.dueDate);
      }
      return 0;
    });

    const totalTasks = tasks.length;
    const calcPercent = (val: number): number =>
      totalTasks > 0 ? Math.round((val / totalTasks) * PERCENT_FACTOR) : 0;

    const donutData: DonutStatusItemDto[] = [
      {
        name: 'Đã hoàn thành',
        key: 'DONE',
        value: doneCount,
        percent: calcPercent(doneCount),
        color: '#16a34a',
      },
      {
        name: 'Đang thực hiện',
        key: 'IN_PROGRESS',
        value: inProgressOnTrackCount,
        percent: calcPercent(inProgressOnTrackCount),
        color: '#2563eb',
      },
      {
        name: 'Chưa bắt đầu',
        key: 'TODO',
        value: todoOnTrackCount,
        percent: calcPercent(todoOnTrackCount),
        color: '#94a3b8',
      },
      {
        name: 'Quá hạn',
        key: 'OVERDUE',
        value: overdueCount,
        percent: calcPercent(overdueCount),
        color: '#ef4444',
      },
    ];

    return {
      byStatus,
      donutData,
      byPriority,
      overdueTasksList: overdueTasksList.slice(0, MAX_OVERDUE_TASKS_REPORT),
    };
  }

  /**
   * 3. Xu hướng hoàn thành công việc theo thời gian (Completion Trend)
   */
  async getCompletionTrend(
    query: QueryReportDto,
    currentUser: AuthenticatedUser,
  ): Promise<CompletionTrendItemDto[]> {
    const projectIds = await this.getAccessibleProjectIds(currentUser, query);

    if (projectIds.length === 0) {
      return [];
    }

    const taskQb = this.taskRepository
      .createQueryBuilder('task')
      .where('task.projectId IN (:...projectIds)', { projectIds })
      .andWhere('task.status = :doneStatus', { doneStatus: TaskStatus.DONE });

    const tasks = await taskQb.getMany();

    // Xác định khoảng thời gian bắt đầu và kết thúc theo múi giờ chuẩn (+07:00)
    const endDateStr =
      query.startDate && query.endDate
        ? query.endDate.slice(0, ISO_DATE_LENGTH)
        : getLocalDateString();
    const startDateStr =
      query.startDate && query.endDate
        ? query.startDate.slice(0, ISO_DATE_LENGTH)
        : addDaysToDateString(endDateStr, -(DEFAULT_TREND_DAYS - 1));

    const [sY, sM, sD] = startDateStr.split('-').map(Number);
    const [eY, eM, eD] = endDateStr.split('-').map(Number);
    const startUtc = Date.UTC(sY, sM - 1, sD);
    const endUtc = Date.UTC(eY, eM - 1, eD);

    const dayDiff = Math.max(
      1,
      Math.round((endUtc - startUtc) / MS_PER_DAY) + 1,
    );

    const trendMap = new Map<string, { label: string; count: number }>();

    if (dayDiff <= MAX_DAILY_TREND_SPAN_DAYS) {
      // Gom nhóm theo từng ngày (YYYY-MM-DD)
      let currentStr = startDateStr;
      while (currentStr <= endDateStr) {
        const day = currentStr.slice(DAY_START_INDEX, ISO_DATE_LENGTH);
        const month = currentStr.slice(MONTH_START_INDEX, MONTH_END_INDEX);
        trendMap.set(currentStr, { label: `${day}/${month}`, count: 0 });
        currentStr = addDaysToDateString(currentStr, 1);
      }

      for (const t of tasks) {
        const completedDate = getLocalDateString(t.completedAt || t.updatedAt);

        if (trendMap.has(completedDate)) {
          const entry = trendMap.get(completedDate);
          if (entry) entry.count++;
        }
      }
    } else {
      // Gom nhóm theo tháng nếu khoảng thời gian dài
      let currYear = sY;
      let currMonth = sM;
      while (currYear < eY || (currYear === eY && currMonth <= eM)) {
        const monthKey = `${currYear}-${String(currMonth).padStart(PAD_LENGTH_TWO, '0')}`;
        const monthLabel = `T${currMonth}/${String(currYear).slice(YEAR_SHORT_SLICE)}`;
        if (!trendMap.has(monthKey)) {
          trendMap.set(monthKey, { label: monthLabel, count: 0 });
        }
        currMonth++;
        if (currMonth > MONTHS_IN_YEAR) {
          currMonth = 1;
          currYear++;
        }
      }

      for (const t of tasks) {
        const completedDateStr = getLocalDateString(t.completedAt || t.updatedAt);
        if (completedDateStr < startDateStr || completedDateStr > endDateStr) {
          continue;
        }
        const { key: monthKey } = getLocalYearMonth(t.completedAt || t.updatedAt);

        if (trendMap.has(monthKey)) {
          const entry = trendMap.get(monthKey);
          if (entry) entry.count++;
        }
      }
    }

    const result: CompletionTrendItemDto[] = [];
    for (const [key, val] of trendMap.entries()) {
      result.push({
        date: val.label,
        completedTasks: val.count,
        label: key,
      });
    }

    return result;
  }

  /**
   * 4. Báo cáo hiệu suất theo nhân sự (Member Performance & Workload)
   */
  async getMemberPerformance(
    query: QueryReportDto,
    currentUser: AuthenticatedUser,
  ): Promise<MemberPerformanceItemDto[]> {
    const projectIds = await this.getAccessibleProjectIds(currentUser, query);

    if (projectIds.length === 0) {
      return [];
    }

    // Lấy danh sách thành viên thuộc các dự án này
    const members = await this.memberRepository.find({
      where: { projectId: In(projectIds) },
      relations: { user: true },
    });

    // Lấy danh sách user duy nhất (loại bỏ admin)
    const userMap = new Map<number, User>();
    for (const m of members) {
      if (m.user && m.user.role !== UserRole.ADMIN) {
        userMap.set(m.user.id, m.user);
      }
    }

    const userIds = Array.from(userMap.keys());
    if (userIds.length === 0) {
      return [];
    }

    // Lấy toàn bộ task trong phạm vi dự án
    const taskQb = this.taskRepository
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.assignees', 'assignees')
      .where('task.projectId IN (:...projectIds)', { projectIds });

    if (query.startDate) {
      taskQb.andWhere('task.createdAt >= :startDate', {
        startDate: getLocalStartOfDay(query.startDate),
      });
    }
    if (query.endDate) {
      taskQb.andWhere('task.createdAt <= :endDate', {
        endDate: getLocalEndOfDay(query.endDate),
      });
    }

    const tasks = await taskQb.getMany();
    const today = getLocalDateString();

    // Tính toán số liệu theo từng user
    const statsByUser = new Map<
      number,
      {
        totalTasks: number;
        completedTasks: number;
        inProgressTasks: number;
        overdueTasks: number;
      }
    >();

    for (const uid of userIds) {
      statsByUser.set(uid, {
        totalTasks: 0,
        completedTasks: 0,
        inProgressTasks: 0,
        overdueTasks: 0,
      });
    }

    for (const task of tasks) {
      const assignedIds = new Set<number>();
      if (task.assigneeId && userMap.has(task.assigneeId)) {
        assignedIds.add(task.assigneeId);
      }
      if (task.assignees && task.assignees.length > 0) {
        for (const u of task.assignees) {
          if (userMap.has(u.id)) {
            assignedIds.add(u.id);
          }
        }
      }

      for (const uid of assignedIds) {
        const stat = statsByUser.get(uid);
        if (stat) {
          stat.totalTasks++;
          if (task.status === TaskStatus.DONE) {
            stat.completedTasks++;
          } else {
            if (task.status === TaskStatus.IN_PROGRESS) stat.inProgressTasks++;
            if (task.dueDate && task.dueDate < today) stat.overdueTasks++;
          }
        }
      }
    }

    const result: MemberPerformanceItemDto[] = [];
    for (const [uid, user] of userMap.entries()) {
      const stat = statsByUser.get(uid) || {
        totalTasks: 0,
        completedTasks: 0,
        inProgressTasks: 0,
        overdueTasks: 0,
      };

      const completionRate =
        stat.totalTasks > 0
          ? Math.round((stat.completedTasks / stat.totalTasks) * PERCENT_FACTOR)
          : 0;

      const todoTasks = Math.max(
        0,
        stat.totalTasks - stat.completedTasks - stat.inProgressTasks,
      );

      const evaluation = this.generateMemberEvaluation({
        totalTasks: stat.totalTasks,
        completedTasks: stat.completedTasks,
        inProgressTasks: stat.inProgressTasks,
        overdueTasks: stat.overdueTasks,
        completionRate,
      });

      result.push({
        userId: user.id,
        fullName: user.fullName,
        email: user.email,
        avatarUrl: user.avatarUrl,
        department: user.department,
        position: user.position,
        totalTasks: stat.totalTasks,
        completedTasks: stat.completedTasks,
        inProgressTasks: stat.inProgressTasks,
        todoTasks,
        overdueTasks: stat.overdueTasks,
        completionRate,
        performanceRating: evaluation.rating,
        progressRemark: evaluation.remark,
        projectId: query.projectId,
      });
    }

    // Sắp xếp theo tổng số task giảm dần để hiển thị biểu đồ phân bổ tải tốt nhất
    result.sort((a, b) => {
      if (b.totalTasks !== a.totalTasks) {
        return b.totalTasks - a.totalTasks;
      }
      return b.completionRate - a.completionRate;
    });

    return result;
  }

  /**
   * Tính toán xếp loại và sinh nhận xét tiến độ làm việc của thành viên
   */
  private generateMemberEvaluation(stat: {
    totalTasks: number;
    completedTasks: number;
    inProgressTasks: number;
    overdueTasks: number;
    completionRate: number;
  }): { rating: string; remark: string } {
    if (stat.totalTasks === 0) {
      return {
        rating: 'NOT_STARTED',
        remark: 'Chưa được phân công công việc trong dự án, sẵn sàng nhận nhiệm vụ mới.',
      };
    }

    if (stat.overdueTasks >= OVERDUE_THRESHOLD_CRITICAL) {
      return {
        rating: 'OVERDUE_RISK',
        remark: `Chậm tiến độ: Có ${stat.overdueTasks} công việc quá hạn cần tập trung xử lý hoặc tái phân bổ nguồn lực.`,
      };
    }

    if (stat.overdueTasks === 1) {
      return {
        rating: 'NEEDS_ATTENTION',
        remark: 'Cần chú ý: Có 1 công việc quá hạn cần hoàn thành sớm để không gián đoạn tiến độ chung.',
      };
    }

    if (stat.inProgressTasks >= MAX_IN_PROGRESS_TASKS_THRESHOLD) {
      return {
        rating: 'OVERLOADED',
        remark: `Tải công việc cao: Đang thực hiện đồng thời ${stat.inProgressTasks} công việc, cần theo dõi tránh quá tải.`,
      };
    }

    if (stat.completionRate >= COMPLETION_RATE_EXCELLENT) {
      return {
        rating: 'EXCELLENT',
        remark: `Tiến độ xuất sắc: Đã hoàn thành ${stat.completedTasks}/${stat.totalTasks} công việc (${stat.completionRate}%), không có việc trễ hạn.`,
      };
    }

    if (stat.completionRate >= COMPLETION_RATE_GOOD) {
      return {
        rating: 'GOOD',
        remark: `Tiến độ ổn định: Đạt ${stat.completionRate}% khối lượng công việc, các nhiệm vụ đang triển khai đúng hạn.`,
      };
    }

    return {
      rating: 'IN_PROGRESS',
      remark: `Đang triển khai: Đã hoàn thành ${stat.completedTasks}/${stat.totalTasks} việc, cần đẩy nhanh để đạt mục tiêu.`,
    };
  }

  /**
   * 5. Báo cáo tiến độ theo từng dự án (Project Progress Table & Chart)
   */
  async getProjectProgress(
    query: QueryReportDto,
    currentUser: AuthenticatedUser,
  ): Promise<ProjectProgressItemDto[]> {
    const projectIds = await this.getAccessibleProjectIds(currentUser, query);

    if (projectIds.length === 0) {
      return [];
    }

    const projects = await this.projectRepository.find({
      where: { id: In(projectIds) },
      relations: { manager: true },
      order: { createdAt: 'DESC' },
    });

    const tasks = await this.taskRepository.find({
      where: { projectId: In(projectIds) },
      select: {
        id: true,
        projectId: true,
        status: true,
        dueDate: true,
      },
    });

    const today = getLocalDateString();

    // Map tasks by project ID
    const tasksByProject = new Map<
      number,
      { total: number; done: number; inProgress: number; overdue: number }
    >();

    for (const p of projects) {
      tasksByProject.set(p.id, { total: 0, done: 0, inProgress: 0, overdue: 0 });
    }

    for (const t of tasks) {
      const entry = tasksByProject.get(t.projectId);
      if (entry) {
        entry.total++;
        if (t.status === TaskStatus.DONE) {
          entry.done++;
        } else {
          if (t.status === TaskStatus.IN_PROGRESS) entry.inProgress++;
          if (t.dueDate && t.dueDate < today) entry.overdue++;
        }
      }
    }

    const result = projects.map((p) => {
      const stat = tasksByProject.get(p.id) || {
        total: 0,
        done: 0,
        inProgress: 0,
        overdue: 0,
      };
      const progress =
        stat.total > 0
          ? Math.round((stat.done / stat.total) * PERCENT_FACTOR)
          : 0;

      return {
        id: p.id,
        name: p.name,
        status: p.status,
        startDate: p.startDate ?? undefined,
        dueDate: p.dueDate ?? undefined,
        totalTasks: stat.total,
        completedTasks: stat.done,
        inProgressTasks: stat.inProgress,
        progress,
        overdueTasks: stat.overdue,
        manager: p.manager
          ? {
              id: p.manager.id,
              fullName: p.manager.fullName,
              email: p.manager.email,
              avatarUrl: p.manager.avatarUrl,
            }
          : undefined,
      };
    });

    // Mặc định sắp xếp theo tiến độ giảm dần
    result.sort((a, b) => b.progress - a.progress);

    return result;
  }
}
