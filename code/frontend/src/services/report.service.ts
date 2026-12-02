import { apiClient } from '../lib/axios';
import type { ApiResponse } from '../types/api';
import type {
  QueryReportParams,
  ReportSummary,
  TaskDistribution,
  MemberPerformanceItem,
  ProjectProgressItem,
  CompletionTrendItem,
} from '../types/report';

export const reportService = {
  /**
   * Báo cáo tổng hợp số liệu
   */
  async getSummary(params?: QueryReportParams): Promise<ReportSummary> {
    const response = await apiClient.get<ApiResponse<ReportSummary>>(
      '/reports/summary',
      { params },
    );
    return response.data.data;
  },

  /**
   * Phân bố công việc theo trạng thái, mức độ ưu tiên & danh sách quá hạn
   */
  async getTaskDistribution(
    params?: QueryReportParams,
  ): Promise<TaskDistribution> {
    const response = await apiClient.get<ApiResponse<TaskDistribution>>(
      '/reports/tasks-distribution',
      { params },
    );
    return response.data.data;
  },

  /**
   * Xu hướng hoàn thành công việc theo thời gian
   */
  async getCompletionTrend(
    params?: QueryReportParams,
  ): Promise<CompletionTrendItem[]> {
    const response = await apiClient.get<ApiResponse<CompletionTrendItem[]>>(
      '/reports/completion-trend',
      { params },
    );
    return response.data.data;
  },

  /**
   * Báo cáo hiệu suất theo từng nhân sự
   */
  async getMemberPerformance(
    params?: QueryReportParams,
  ): Promise<MemberPerformanceItem[]> {
    const response = await apiClient.get<ApiResponse<MemberPerformanceItem[]>>(
      '/reports/member-performance',
      { params },
    );
    return response.data.data;
  },

  /**
   * Báo cáo tiến độ theo từng dự án
   */
  async getProjectProgress(
    params?: QueryReportParams,
  ): Promise<ProjectProgressItem[]> {
    const response = await apiClient.get<ApiResponse<ProjectProgressItem[]>>(
      '/reports/project-progress',
      { params },
    );
    return response.data.data;
  },
};
