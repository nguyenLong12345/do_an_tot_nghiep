import type { User } from './auth';
import type { Task } from './task';

export const ExtensionStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
} as const;

export type ExtensionStatus =
  (typeof ExtensionStatus)[keyof typeof ExtensionStatus];

export interface DeadlineExtension {
  id: number;
  taskId: number;
  requesterId: number;
  reviewerId?: number;
  currentDueDate: string;
  proposedDueDate: string;
  reason: string;
  note?: string;
  status: ExtensionStatus;
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
  task?: Task;
  requester?: User;
  reviewer?: User;
}

export interface CreateDeadlineExtensionPayload {
  proposedDueDate: string;
  reason: string;
}

export interface ReviewDeadlineExtensionPayload {
  status: ExtensionStatus;
  note?: string;
}

export interface QueryDeadlineExtensionParams {
  status?: ExtensionStatus;
  projectId?: number;
}
