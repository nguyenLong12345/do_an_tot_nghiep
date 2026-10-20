import { apiClient } from '../lib/axios';
import type { ApiResponse } from '../types/api';
import type {
  Roadmap,
  CreateRoadmapPayload,
  UpdateRoadmapPayload,
} from '../types/roadmap';

export const roadmapService = {
  async getProjectRoadmaps(projectId: number): Promise<ApiResponse<Roadmap[]>> {
    const response = await apiClient.get<ApiResponse<Roadmap[]>>(
      `/projects/${projectId}/roadmaps`,
    );
    return response.data;
  },

  async createRoadmap(
    projectId: number,
    payload: CreateRoadmapPayload,
  ): Promise<ApiResponse<Roadmap>> {
    const response = await apiClient.post<ApiResponse<Roadmap>>(
      `/projects/${projectId}/roadmaps`,
      payload,
    );
    return response.data;
  },

  async updateRoadmap(
    id: number,
    payload: UpdateRoadmapPayload,
  ): Promise<ApiResponse<Roadmap>> {
    const response = await apiClient.patch<ApiResponse<Roadmap>>(
      `/roadmaps/${id}`,
      payload,
    );
    return response.data;
  },

  async deleteRoadmap(id: number): Promise<ApiResponse<null>> {
    const response = await apiClient.delete<ApiResponse<null>>(
      `/roadmaps/${id}`,
    );
    return response.data;
  },
};
