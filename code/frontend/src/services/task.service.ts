import { apiClient } from '../lib/axios';
import type { ApiResponse } from '../types/api';
import type {
  Task,
  CreateTaskPayload,
  UpdateTaskPayload,
  QueryTaskParams,
  TaskStatus,
} from '../types/task';

export const taskService = {
  async getAllTasks(
    params?: QueryTaskParams,
  ): Promise<ApiResponse<Task[]>> {
    const response = await apiClient.get<ApiResponse<Task[]>>('/tasks', {
      params,
    });
    return response.data;
  },

  async getTasks(
    projectId: number,
    params?: QueryTaskParams,
  ): Promise<ApiResponse<Task[]>> {
    const response = await apiClient.get<ApiResponse<Task[]>>(
      `/projects/${projectId}/tasks`,
      { params },
    );
    return response.data;
  },

  async getTask(id: number): Promise<ApiResponse<Task>> {
    const response = await apiClient.get<ApiResponse<Task>>(`/tasks/${id}`);
    return response.data;
  },

  async createTask(
    projectId: number,
    payload: CreateTaskPayload,
  ): Promise<ApiResponse<Task>> {
    const response = await apiClient.post<ApiResponse<Task>>(
      `/projects/${projectId}/tasks`,
      payload,
    );
    return response.data;
  },

  async updateTask(
    id: number,
    payload: UpdateTaskPayload,
  ): Promise<ApiResponse<Task>> {
    const response = await apiClient.patch<ApiResponse<Task>>(
      `/tasks/${id}`,
      payload,
    );
    return response.data;
  },

  async updateTaskStatus(
    id: number,
    status: TaskStatus,
  ): Promise<ApiResponse<Task>> {
    const response = await apiClient.patch<ApiResponse<Task>>(
      `/tasks/${id}/status`,
      { status },
    );
    return response.data;
  },

  async deleteTask(id: number): Promise<ApiResponse<void>> {
    const response = await apiClient.delete<ApiResponse<void>>(`/tasks/${id}`);
    return response.data;
  },

  async getMyNewTasks(): Promise<ApiResponse<Task[]>> {
    const response = await apiClient.get<ApiResponse<Task[]>>('/tasks/my-new-tasks');
    return response.data;
  },

  async acknowledgeNewTasks(
    taskIds?: number[],
  ): Promise<ApiResponse<{ success: boolean; affected: number }>> {
    const response = await apiClient.patch<
      ApiResponse<{ success: boolean; affected: number }>
    >('/tasks/my-new-tasks/acknowledge', { taskIds });
    return response.data;
  },
};
