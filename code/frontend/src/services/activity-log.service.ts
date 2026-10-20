import { apiClient } from '../lib/axios';
import type { ApiResponse } from '../types/api';
import type {
  ActivityLogListResponse,
  QueryActivityLogParams,
} from '../types/activity-log';

export const activityLogService = {
  /**
   * Lấy nhật ký hoạt động hệ thống (phân quyền theo vai trò)
   */
  async getActivityLogs(
    params?: QueryActivityLogParams,
  ): Promise<ApiResponse<ActivityLogListResponse>> {
    const response = await apiClient.get<ApiResponse<ActivityLogListResponse>>(
      '/activity-logs',
      { params },
    );
    return response.data;
  },

  /**
   * Lấy nhật ký hoạt động của một dự án cụ thể
   */
  async getProjectActivityLogs(
    projectId: number,
    params?: QueryActivityLogParams,
  ): Promise<ApiResponse<ActivityLogListResponse>> {
    const response = await apiClient.get<ApiResponse<ActivityLogListResponse>>(
      `/activity-logs/project/${projectId}`,
      { params },
    );
    return response.data;
  },
};
