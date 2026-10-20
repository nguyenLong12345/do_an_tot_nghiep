import type { Task } from './task';

export const MilestoneStatus = {
  PENDING: 'PENDING',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
} as const;

export type MilestoneStatus =
  (typeof MilestoneStatus)[keyof typeof MilestoneStatus];

export interface Roadmap {
  id: number;
  projectId: number;
  title: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  orderIndex: number;
  createdAt: string;
  updatedAt: string;
  milestones?: Milestone[];
}

export interface CreateRoadmapPayload {
  title: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  orderIndex?: number;
}

export interface UpdateRoadmapPayload extends Partial<CreateRoadmapPayload> {}

export interface Milestone {
  id: number;
  projectId: number;
  roadmapId?: number;
  title: string;
  description?: string;
  dueDate: string;
  status: MilestoneStatus;
  createdAt: string;
  updatedAt: string;
  roadmap?: Roadmap;
  tasks?: Task[];
  totalTasks?: number;
  doneTasks?: number;
  progressPercentage?: number;
}

export interface CreateMilestonePayload {
  title: string;
  description?: string;
  dueDate: string;
  roadmapId?: number;
  status?: MilestoneStatus;
}

export interface UpdateMilestonePayload extends Partial<CreateMilestonePayload> {}

export interface QueryMilestoneParams {
  roadmapId?: number;
  status?: MilestoneStatus;
}
