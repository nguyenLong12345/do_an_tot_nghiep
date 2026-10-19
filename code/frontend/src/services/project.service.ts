import { apiClient } from '../lib/axios';
import type { ApiResponse } from '../types/api';
import type {
  Project,
  ProjectMember,
  CreateProjectPayload,
  UpdateProjectPayload,
  QueryProjectParams,
  AddProjectMemberPayload,
} from '../types/project';

export interface PaginatedProjectsResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: {
    data: Project[];
    meta: {
      page: number;
      limit: number;
      totalItems: number;
      totalPages: number;
    };
  };
}

export const projectService = {
  async getProjects(params?: QueryProjectParams): Promise<PaginatedProjectsResponse> {
    const response = await apiClient.get<PaginatedProjectsResponse>('/projects', {
      params,
    });
    return response.data;
  },

  async getProject(id: number): Promise<ApiResponse<Project>> {
    const response = await apiClient.get<ApiResponse<Project>>(`/projects/${id}`);
    return response.data;
  },

  async createProject(payload: CreateProjectPayload): Promise<ApiResponse<Project>> {
    const response = await apiClient.post<ApiResponse<Project>>('/projects', payload);
    return response.data;
  },

  async updateProject(
    id: number,
    payload: UpdateProjectPayload,
  ): Promise<ApiResponse<Project>> {
    const response = await apiClient.patch<ApiResponse<Project>>(
      `/projects/${id}`,
      payload,
    );
    return response.data;
  },

  async deleteProject(id: number): Promise<ApiResponse<void>> {
    const response = await apiClient.delete<ApiResponse<void>>(`/projects/${id}`);
    return response.data;
  },

  async getProjectMembers(projectId: number): Promise<ApiResponse<ProjectMember[]>> {
    const response = await apiClient.get<ApiResponse<ProjectMember[]>>(
      `/projects/${projectId}/members`,
    );
    return response.data;
  },

  async addProjectMember(
    projectId: number,
    payload: AddProjectMemberPayload,
  ): Promise<ApiResponse<ProjectMember>> {
    const response = await apiClient.post<ApiResponse<ProjectMember>>(
      `/projects/${projectId}/members`,
      payload,
    );
    return response.data;
  },

  async removeProjectMember(
    projectId: number,
    userId: number,
  ): Promise<ApiResponse<void>> {
    const response = await apiClient.delete<ApiResponse<void>>(
      `/projects/${projectId}/members/${userId}`,
    );
    return response.data;
  },
};
