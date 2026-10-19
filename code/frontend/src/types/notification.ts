export const NotificationType = {
  TASK_CREATED: 'TASK_CREATED',
  TASK_ASSIGNED: 'TASK_ASSIGNED',
  TASK_STATUS_CHANGED: 'TASK_STATUS_CHANGED',
  DEADLINE_CHANGED: 'DEADLINE_CHANGED',
  DEADLINE_REQUEST: 'DEADLINE_REQUEST',
  DEADLINE_APPROVED: 'DEADLINE_APPROVED',
  DEADLINE_REJECTED: 'DEADLINE_REJECTED',
  COMMENT_ADDED: 'COMMENT_ADDED',
  PROJECT_ADDED: 'PROJECT_ADDED',
  PROJECT_UPDATED: 'PROJECT_UPDATED',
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
  recipientId: number;
  title: string;
  content: string;
  type: NotificationType;
  referenceType?: ReferenceType;
  referenceId?: number;
  isRead: boolean;
  readAt?: string;
  createdAt: string;
}
