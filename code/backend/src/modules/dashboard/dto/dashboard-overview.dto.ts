import { ApiProperty } from '@nestjs/swagger';
import {
  ProjectStatus,
  TaskPriority,
  TaskStatus,
  UserRole,
} from '../../../common/constants/system.constant';

export class DashboardMetricsDto {
  @ApiProperty({ description: 'Tổng số dự án' })
  totalProjects: number;

  @ApiProperty({ description: 'Số dự án đang triển khai' })
  activeProjects: number;

  @ApiProperty({ description: 'Số dự án đã hoàn thành' })
  completedProjects: number;

  @ApiProperty({ description: 'Tổng số công việc' })
  totalTasks: number;

  @ApiProperty({ description: 'Số công việc chưa bắt đầu' })
  todoTasks: number;

  @ApiProperty({ description: 'Số công việc đang thực hiện' })
  inProgressTasks: number;

  @ApiProperty({ description: 'Số công việc đã hoàn thành' })
  completedTasks: number;

  @ApiProperty({ description: 'Số công việc quá hạn' })
  overdueTasks: number;

  @ApiProperty({ description: 'Số công việc sắp đến hạn trong 7 ngày tới' })
  upcomingDeadlines: number;

  @ApiProperty({ description: 'Tổng số nhân sự hoạt động (chỉ Admin)', required: false })
  totalUsers?: number;

  @ApiProperty({ description: 'Số yêu cầu gia hạn deadline đang chờ duyệt', required: false })
  pendingExtensions?: number;

  @ApiProperty({ description: 'Số hoạt động trong ngày hôm nay (chỉ Admin)', required: false })
  todayActivities?: number;

  @ApiProperty({ description: 'Số công việc đến hạn hôm nay của người dùng', required: false })
  todayTasks?: number;
}

export class DashboardProjectSummaryDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  name: string;

  @ApiProperty()
  code: string;

  @ApiProperty({ enum: ProjectStatus })
  status: ProjectStatus;

  @ApiProperty({ required: false })
  startDate?: string;

  @ApiProperty({ required: false })
  dueDate?: string;

  @ApiProperty({ required: false })
  manager?: {
    id: number;
    fullName: string;
    avatarUrl?: string;
  };

  @ApiProperty()
  totalTasks: number;

  @ApiProperty()
  completedTasks: number;

  @ApiProperty()
  progress: number;

  @ApiProperty()
  memberCount: number;
}

export class DashboardPriorityTaskDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  title: string;

  @ApiProperty({ enum: TaskPriority })
  priority: TaskPriority;

  @ApiProperty({ enum: TaskStatus })
  status: TaskStatus;

  @ApiProperty({ required: false })
  dueDate?: string;

  @ApiProperty()
  isOverdue: boolean;

  @ApiProperty()
  project: {
    id: number;
    name: string;
    code: string;
  };

  @ApiProperty({ type: [Object] })
  assignees: Array<{
    id: number;
    fullName: string;
    avatarUrl?: string;
  }>;
}

export class DashboardActivityDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  action: string;

  @ApiProperty()
  entityType: string;

  @ApiProperty()
  entityId: number;

  @ApiProperty({ required: false, nullable: true })
  details?: string | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  user: {
    id: number;
    fullName: string;
    avatarUrl?: string;
    role: string;
  };

  @ApiProperty({ required: false, nullable: true })
  project?: {
    id: number;
    name: string;
    code: string;
  } | null;
}

export class DashboardTaskDistributionDto {
  @ApiProperty()
  byStatus: {
    todo: number;
    inProgress: number;
    done: number;
  };

  @ApiProperty()
  byPriority: {
    low: number;
    medium: number;
    high: number;
    urgent: number;
  };
}

export class DashboardOverviewResponseDto {
  @ApiProperty({ enum: UserRole })
  role: UserRole;

  @ApiProperty({ type: DashboardMetricsDto })
  metrics: DashboardMetricsDto;

  @ApiProperty({ type: DashboardTaskDistributionDto })
  taskDistribution: DashboardTaskDistributionDto;

  @ApiProperty({ type: [DashboardProjectSummaryDto] })
  projectsSummary: DashboardProjectSummaryDto[];

  @ApiProperty({ type: [DashboardPriorityTaskDto] })
  priorityTasks: DashboardPriorityTaskDto[];

  @ApiProperty({ type: [DashboardActivityDto] })
  recentActivities: DashboardActivityDto[];
}

