import { apiClient } from '../lib/axios';
import type { ApiResponse } from '../types/api';
import type { DashboardOverviewResponse } from '../types/dashboard';

export const dashboardService = {
  async getOverview(): Promise<DashboardOverviewResponse> {
    const response = await apiClient.get<ApiResponse<DashboardOverviewResponse>>(
      '/dashboard/overview',
    );
    return response.data.data;
  },
};

