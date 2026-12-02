import { UserRole } from './auth';
import { ProjectStatus } from './project';
import { TaskPriority, TaskStatus } from './task';

export interface DashboardMetrics {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  totalTasks: number;
  todoTasks: number;
  inProgressTasks: number;
  completedTasks: number;
  overdueTasks: number;
  upcomingDeadlines: number;
  totalUsers?: number;
  pendingExtensions?: number;
  todayActivities?: number;
  todayTasks?: number;
}

export interface DashboardProjectSummary {
  id: number;
  name: string;
  code: string;
  status: ProjectStatus;
  startDate?: string;
  dueDate?: string;
  manager?: {
    id: number;
    fullName: string;
    avatarUrl?: string;
  };
  totalTasks: number;
  completedTasks: number;
  progress: number;
  memberCount: number;
}

export interface DashboardPriorityTask {
  id: number;
  title: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate?: string;
  isOverdue: boolean;
  project: {
    id: number;
    name: string;
    code: string;
  };
  assignees: Array<{
    id: number;
    fullName: string;
    avatarUrl?: string;
  }>;
}

export interface DashboardActivity {
  id: number;
  action: string;
  entityType: string;
  entityId: number;
  entityName?: string;
  projectName?: string;
  details?: string | null;
  createdAt: string;
  user: {
    id: number;
    fullName: string;
    avatarUrl?: string;
    role: string;
  };
  project?: {
    id: number;
    name: string;
    code: string;
  } | null;
}

export interface DashboardTaskDistribution {
  byStatus: {
    todo: number;
    inProgress: number;
    done: number;
  };
  byPriority: {
    low: number;
    medium: number;
    high: number;
    urgent: number;
  };
}

export interface DashboardOverviewResponse {
  role: UserRole;
  metrics: DashboardMetrics;
  taskDistribution: DashboardTaskDistribution;
  projectsSummary: DashboardProjectSummary[];
  priorityTasks: DashboardPriorityTask[];
  recentActivities: DashboardActivity[];
}

