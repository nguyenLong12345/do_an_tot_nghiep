export const ActivityAction = {
  CREATE: 'CREATE',
  UPDATE: 'UPDATE',
  DELETE: 'DELETE',
  STATUS_CHANGE: 'STATUS_CHANGE',
  ASSIGN: 'ASSIGN',
  APPROVE: 'APPROVE',
  REJECT: 'REJECT',
  LOGIN: 'LOGIN',
  LOCK: 'LOCK',
  UNLOCK: 'UNLOCK',
  BROADCAST: 'BROADCAST',
} as const;

export type ActivityAction =
  (typeof ActivityAction)[keyof typeof ActivityAction];

export const ActivityEntityType = {
  PROJECT: 'PROJECT',
  TASK: 'TASK',
  EXTENSION: 'EXTENSION',
  MEMBER: 'MEMBER',
  COMMENT: 'COMMENT',
  ROADMAP: 'ROADMAP',
  MILESTONE: 'MILESTONE',
  USER: 'USER',
  FILE: 'FILE',
  SYSTEM: 'SYSTEM',
  AUTH: 'AUTH',
} as const;

export type ActivityEntityType =
  (typeof ActivityEntityType)[keyof typeof ActivityEntityType];

export interface ActivityLogActor {
  id: number;
  fullName: string;
  email: string;
  avatarUrl?: string;
  role: string;
}

export interface ActivityLogProject {
  id: number;
  name: string;
  code: string;
}

export interface ActivityLogItem {
  id: number;
  userId: number;
  user?: ActivityLogActor;
  projectId?: number | null;
  project?: ActivityLogProject | null;
  action: ActivityAction;
  entityType: ActivityEntityType;
  entityId: number;
  details?: string | null;
  ipAddress?: string | null;
  createdAt: string;
}

export interface ActivityLogListResponse {
  items: ActivityLogItem[];
  total: number;
  page: number;
  limit: number;
}

export interface QueryActivityLogParams {
  page?: number;
  limit?: number;
  projectId?: number;
  userId?: number;
  action?: ActivityAction;
  entityType?: ActivityEntityType;
  search?: string;
  startDate?: string;
  endDate?: string;
  scope?: string;
}
