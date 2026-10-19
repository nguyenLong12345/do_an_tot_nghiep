import type { User } from './auth';

export interface TaskComment {
  id: number;
  taskId: number;
  userId: number;
  parentId?: number | null;
  content: string;
  createdAt: string;
  updatedAt: string;
  user: User;
  parent?: TaskComment | null;
}

export interface CreateTaskCommentPayload {
  content: string;
  parentId?: number;
}

export interface UpdateTaskCommentPayload {
  content: string;
}
