import { apiClient } from '../lib/axios';
import type { ApiResponse } from '../types/api';
import type {
  DeadlineExtension,
  CreateDeadlineExtensionPayload,
  ReviewDeadlineExtensionPayload,
  QueryDeadlineExtensionParams,
} from '../types/extension';

export const extensionService = {
  /**
   * Thành viên gửi yêu cầu xin gia hạn deadline
   */
  async requestExtension(
    taskId: number,
    payload: CreateDeadlineExtensionPayload,
  ): Promise<ApiResponse<DeadlineExtension>> {
    const response = await apiClient.post<ApiResponse<DeadlineExtension>>(
      `/tasks/${taskId}/deadline-extensions`,
      payload,
    );
    return response.data;
  },

  /**
   * Quản lý dự án (PM) hoặc Admin duyệt / từ chối yêu cầu gia hạn
   */
  async reviewExtension(
    id: number,
    payload: ReviewDeadlineExtensionPayload,
  ): Promise<ApiResponse<DeadlineExtension>> {
    const response = await apiClient.patch<ApiResponse<DeadlineExtension>>(
      `/deadline-extensions/${id}/review`,
      payload,
    );
    return response.data;
  },

  /**
   * Lấy danh sách các yêu cầu gia hạn trong dự án
   */
  async getProjectExtensions(
    projectId: number,
    params?: QueryDeadlineExtensionParams,
  ): Promise<ApiResponse<DeadlineExtension[]>> {
    const response = await apiClient.get<ApiResponse<DeadlineExtension[]>>(
      `/projects/${projectId}/deadline-extensions`,
      { params },
    );
    return response.data;
  },

  /**
   * Lấy lịch sử yêu cầu gia hạn của một công việc cụ thể
   */
  async getTaskExtensions(
    taskId: number,
  ): Promise<ApiResponse<DeadlineExtension[]>> {
    const response = await apiClient.get<ApiResponse<DeadlineExtension[]>>(
      `/tasks/${taskId}/deadline-extensions`,
    );
    return response.data;
  },

  /**
   * Lấy danh sách các yêu cầu cá nhân của chính mình
   */
  async getMyExtensions(
    params?: QueryDeadlineExtensionParams,
  ): Promise<ApiResponse<DeadlineExtension[]>> {
    const response = await apiClient.get<ApiResponse<DeadlineExtension[]>>(
      `/my/deadline-extensions`,
      { params },
    );
    return response.data;
  },

  /**
   * Lấy toàn bộ yêu cầu gia hạn theo phạm vi quyền hạn (cho trang /extensions tập trung)
   */
  async getAllExtensions(
    params?: QueryDeadlineExtensionParams,
  ): Promise<ApiResponse<DeadlineExtension[]>> {
    const response = await apiClient.get<ApiResponse<DeadlineExtension[]>>(
      `/deadline-extensions`,
      { params },
    );
    return response.data;
  },
};
