export const NotificationType = {
  TASK_CREATED: 'TASK_CREATED',
  TASK_ASSIGNED: 'TASK_ASSIGNED',
  TASK_UPDATED: 'TASK_UPDATED',
  TASK_STATUS_CHANGED: 'TASK_STATUS_CHANGED',
  DEADLINE_CHANGED: 'DEADLINE_CHANGED',
  DEADLINE_REQUEST: 'DEADLINE_REQUEST',
  DEADLINE_APPROVED: 'DEADLINE_APPROVED',
  DEADLINE_REJECTED: 'DEADLINE_REJECTED',
  COMMENT_ADDED: 'COMMENT_ADDED',
  COMMENT_REPLIED: 'COMMENT_REPLIED',
  PROJECT_MEMBER_ADDED: 'PROJECT_MEMBER_ADDED',
  PROJECT_MEMBER_REMOVED: 'PROJECT_MEMBER_REMOVED',
  PROJECT_UPDATED: 'PROJECT_UPDATED',
  FILE_UPLOADED: 'FILE_UPLOADED',
  TASK_OVERDUE: 'TASK_OVERDUE',
  SYSTEM: 'SYSTEM',
} as const;

export type NotificationType =
  (typeof NotificationType)[keyof typeof NotificationType];

export const ReferenceType = {
  TASK: 'TASK',
  PROJECT: 'PROJECT',
  EXTENSION: 'EXTENSION',
  SYSTEM: 'SYSTEM',
} as const;

export type ReferenceType = (typeof ReferenceType)[keyof typeof ReferenceType];

export interface NotificationItem {
  id: number;
  userId: number;
  title: string;
  content: string;
  type: NotificationType;
  referenceType?: ReferenceType;
  referenceId?: number | null;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}

export interface NotificationListResponse {
  items: NotificationItem[];
  total: number;
  unreadCount: number;
  page: number;
  limit: number;
}

export interface QueryNotificationParams {
  page?: number;
  limit?: number;
  isRead?: boolean;
  type?: NotificationType;
}
