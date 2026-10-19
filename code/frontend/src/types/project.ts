import type { User } from './auth';

export const ProjectStatus = {
  PLANNING: 'PLANNING',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  ON_HOLD: 'ON_HOLD',
  CANCELLED: 'CANCELLED',
} as const;

export type ProjectStatus = (typeof ProjectStatus)[keyof typeof ProjectStatus];

export const ProjectMemberRole = {
  LEAD: 'LEAD',
  MEMBER: 'MEMBER',
} as const;

export type ProjectMemberRole =
  (typeof ProjectMemberRole)[keyof typeof ProjectMemberRole];

export interface ProjectMember {
  id: number;
  projectId: number;
  userId: number;
  roleInProject: ProjectMemberRole;
  joinedAt: string;
  user?: User;
}

export interface Project {
  id: number;
  name: string;
  code: string;
  description?: string;
  status: ProjectStatus;
  startDate?: string;
  dueDate?: string;
  managerId: number;
  manager?: User;
  members?: ProjectMember[];
  membersCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProjectPayload {
  name: string;
  code: string;
  description?: string;
  status?: ProjectStatus;
  startDate?: string;
  dueDate?: string;
  managerId?: number;
}

export interface UpdateProjectPayload {
  name?: string;
  code?: string;
  description?: string;
  status?: ProjectStatus;
  startDate?: string;
  dueDate?: string;
  managerId?: number;
}

export interface QueryProjectParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: ProjectStatus;
}

export interface AddProjectMemberPayload {
  userId: number;
  roleInProject?: ProjectMemberRole;
}
