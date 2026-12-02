export interface QueryReportParams {
  projectId?: number;
  managerId?: number;
  projectStatus?: string;
  startDate?: string;
  endDate?: string;
}

export interface ReportSummary {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  planningProjects: number;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  todoTasks: number;
  overdueTasks: number;
  completionRate: number;
  onTimeRate: number;
}

export interface OverdueTaskItem {
  id: number;
  title: string;
  projectId: number;
  projectName: string;
  dueDate?: string;
  priority: string;
  status: string;
  assigneeName?: string;
  assigneeAvatar?: string;
}

export interface DonutStatusItem {
  name: string;
  key: string;
  value: number;
  percent: number;
  color: string;
}

export interface TaskDistribution {
  byStatus: {
    TODO: number;
    IN_PROGRESS: number;
    DONE: number;
  };
  donutData?: DonutStatusItem[];
  byPriority: {
    LOW: number;
    MEDIUM: number;
    HIGH: number;
    URGENT: number;
  };
  overdueTasksList: OverdueTaskItem[];
}

export interface CompletionTrendItem {
  date: string;
  completedTasks: number;
  label?: string;
}

export interface MemberPerformanceItem {
  userId: number;
  fullName: string;
  email: string;
  avatarUrl?: string;
  department?: string;
  position?: string;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  todoTasks: number;
  overdueTasks: number;
  completionRate: number;
  performanceRating?: string;
  progressRemark?: string;
  projectId?: number;
}

export interface ProjectManagerInfo {
  id: number;
  fullName: string;
  email: string;
  avatarUrl?: string;
}

export interface ProjectProgressItem {
  id: number;
  name: string;
  status: string;
  startDate?: string;
  dueDate?: string;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  progress: number;
  overdueTasks: number;
  manager?: ProjectManagerInfo;
}
