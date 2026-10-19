import { apiClient } from '../lib/axios';
import type { ApiResponse } from '../types/api';
import type {
  TaskComment,
  CreateTaskCommentPayload,
  UpdateTaskCommentPayload,
} from '../types/comment';

export const commentService = {
  /**
   * Lấy danh sách bình luận của task
   */
  async getComments(taskId: number): Promise<ApiResponse<TaskComment[]>> {
    const response = await apiClient.get<ApiResponse<TaskComment[]>>(
      `/tasks/${taskId}/comments`,
    );
    return response.data;
  },

  /**
   * Thêm bình luận mới vào task
   */
  async createComment(
    taskId: number,
    payload: CreateTaskCommentPayload,
  ): Promise<ApiResponse<TaskComment>> {
    const response = await apiClient.post<ApiResponse<TaskComment>>(
      `/tasks/${taskId}/comments`,
      payload,
    );
    return response.data;
  },

  /**
   * Chỉnh sửa bình luận (Tác giả)
   */
  async updateComment(
    id: number,
    payload: UpdateTaskCommentPayload,
  ): Promise<ApiResponse<TaskComment>> {
    const response = await apiClient.patch<ApiResponse<TaskComment>>(
      `/comments/${id}`,
      payload,
    );
    return response.data;
  },

  /**
   * Xóa bình luận (Tác giả hoặc Admin)
   */
  async deleteComment(id: number): Promise<ApiResponse<{ success: boolean; message: string }>> {
    const response = await apiClient.delete<
      ApiResponse<{ success: boolean; message: string }>
    >(`/comments/${id}`);
    return response.data;
  },
};
