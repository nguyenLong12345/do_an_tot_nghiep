import type { User } from './auth';
import type { Project } from './project';

export const TaskStatus = {
  TODO: 'TODO',
  IN_PROGRESS: 'IN_PROGRESS',
  DONE: 'DONE',
} as const;

export type TaskStatus = (typeof TaskStatus)[keyof typeof TaskStatus];

export const TaskPriority = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  URGENT: 'URGENT',
} as const;

export type TaskPriority = (typeof TaskPriority)[keyof typeof TaskPriority];

export interface Task {
  id: number;
  projectId: number;
  milestoneId?: number;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId?: number;
  creatorId: number;
  startDate?: string;
  dueDate?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
  project?: Project;
  assignee?: User;
  assignees?: User[];
  creator?: User;
}

export interface CreateTaskPayload {
  title: string;
  description?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
  assigneeIds?: number[];
  assigneeId?: number;
  milestoneId?: number;
  startDate?: string;
  dueDate?: string;
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
  assigneeIds?: number[];
  assigneeId?: number | null;
  milestoneId?: number | null;
  startDate?: string | null;
  dueDate?: string | null;
}

export interface UpdateTaskStatusPayload {
  status: TaskStatus;
}

export interface QueryTaskParams {
  search?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assigneeId?: number;
  projectId?: number;
  milestoneId?: number;
  onlyMyTasks?: boolean;
  isOverdue?: boolean;
}
