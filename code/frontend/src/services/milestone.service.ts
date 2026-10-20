import { apiClient } from '../lib/axios';
import type { ApiResponse } from '../types/api';
import type {
  Milestone,
  CreateMilestonePayload,
  UpdateMilestonePayload,
  QueryMilestoneParams,
} from '../types/roadmap';

export const milestoneService = {
  async getProjectMilestones(
    projectId: number,
    params?: QueryMilestoneParams,
  ): Promise<ApiResponse<Milestone[]>> {
    const response = await apiClient.get<ApiResponse<Milestone[]>>(
      `/projects/${projectId}/milestones`,
      { params },
    );
    return response.data;
  },

  async createMilestone(
    projectId: number,
    payload: CreateMilestonePayload,
  ): Promise<ApiResponse<Milestone>> {
    const response = await apiClient.post<ApiResponse<Milestone>>(
      `/projects/${projectId}/milestones`,
      payload,
    );
    return response.data;
  },

  async updateMilestone(
    id: number,
    payload: UpdateMilestonePayload,
  ): Promise<ApiResponse<Milestone>> {
    const response = await apiClient.patch<ApiResponse<Milestone>>(
      `/milestones/${id}`,
      payload,
    );
    return response.data;
  },

  async deleteMilestone(id: number): Promise<ApiResponse<null>> {
    const response = await apiClient.delete<ApiResponse<null>>(
      `/milestones/${id}`,
    );
    return response.data;
  },
};
