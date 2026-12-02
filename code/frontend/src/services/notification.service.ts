import { apiClient } from '../lib/axios';
import type { ApiResponse } from '../types/api';
import type {
  NotificationItem,
  NotificationListResponse,
  QueryNotificationParams,
  BroadcastNotificationPayload,
  BroadcastResult,
  BroadcastHistoryResponse,
} from '../types/notification';

export const notificationService = {
  /**
   * Lấy danh sách thông báo phân trang của người dùng hiện tại
   */
  async getNotifications(
    params?: QueryNotificationParams,
  ): Promise<ApiResponse<NotificationListResponse>> {
    const response = await apiClient.get<ApiResponse<NotificationListResponse>>(
      '/notifications',
      { params },
    );
    return response.data;
  },

  /**
   * Lấy số lượng thông báo chưa đọc để hiển thị Badge chuông
   */
  async getUnreadCount(): Promise<ApiResponse<{ unreadCount: number }>> {
    const response = await apiClient.get<ApiResponse<{ unreadCount: number }>>(
      '/notifications/unread-count',
    );
    return response.data;
  },

  /**
   * Admin phát thông báo hệ thống
   */
  async broadcastNotification(
    payload: BroadcastNotificationPayload,
  ): Promise<ApiResponse<BroadcastResult>> {
    const response = await apiClient.post<ApiResponse<BroadcastResult>>(
      '/notifications/broadcast',
      payload,
    );
    return response.data;
  },

  /**
   * Admin lấy lịch sử thông báo đã phát
   */
  async getBroadcastHistory(params?: {
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<BroadcastHistoryResponse>> {
    const response = await apiClient.get<ApiResponse<BroadcastHistoryResponse>>(
      '/notifications/broadcast/history',
      { params },
    );
    return response.data;
  },

  /**
   * Đánh dấu một thông báo cụ thể là đã đọc
   */
  async markAsRead(id: number): Promise<ApiResponse<NotificationItem>> {
    const response = await apiClient.patch<ApiResponse<NotificationItem>>(
      `/notifications/${id}/read`,
    );
    return response.data;
  },

  /**
   * Đánh dấu toàn bộ thông báo là đã đọc
   */
  async markAllAsRead(): Promise<
    ApiResponse<{ success: boolean; affected?: number }>
  > {
    const response = await apiClient.patch<
      ApiResponse<{ success: boolean; affected?: number }>
    >('/notifications/read-all');
    return response.data;
  },

  /**
   * Xóa một thông báo
   */
  async deleteNotification(
    id: number,
  ): Promise<ApiResponse<{ success: boolean }>> {
    const response = await apiClient.delete<ApiResponse<{ success: boolean }>>(
      `/notifications/${id}`,
    );
    return response.data;
  },
};
