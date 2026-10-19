import { apiClient } from '../lib/axios';
import type { ApiResponse } from '../types/api';
import type {
  User,
  CreateUserPayload,
  UpdateUserPayload,
  QueryUserParams,
  UserStatus,
} from '../types/auth';

export interface PaginatedUsersResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: {
    data: User[];
    meta: {
      page: number;
      limit: number;
      totalItems: number;
      totalPages: number;
    };
  };
}

export const userService = {
  async getUsers(params?: QueryUserParams): Promise<PaginatedUsersResponse> {
    const response = await apiClient.get<PaginatedUsersResponse>('/users', {
      params,
    });
    return response.data;
  },

  async getUser(id: number): Promise<ApiResponse<User>> {
    const response = await apiClient.get<ApiResponse<User>>(`/users/${id}`);
    return response.data;
  },

  async createUser(payload: CreateUserPayload): Promise<ApiResponse<User>> {
    const response = await apiClient.post<ApiResponse<User>>('/users', payload);
    return response.data;
  },

  async updateUser(
    id: number,
    payload: UpdateUserPayload,
  ): Promise<ApiResponse<User>> {
    const response = await apiClient.patch<ApiResponse<User>>(
      `/users/${id}`,
      payload,
    );
    return response.data;
  },

  async updateUserStatus(
    id: number,
    status: UserStatus,
  ): Promise<ApiResponse<User>> {
    const response = await apiClient.patch<ApiResponse<User>>(
      `/users/${id}/status`,
      { status },
    );
    return response.data;
  },

  async updateProfile(payload: {
    fullName?: string;
    phone?: string;
    avatarUrl?: string;
  }): Promise<ApiResponse<User>> {
    const response = await apiClient.patch<ApiResponse<User>>(
      '/users/profile',
      payload,
    );
    return response.data;
  },

  async uploadAvatar(file: File): Promise<ApiResponse<User>> {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post<ApiResponse<User>>(
      '/users/profile/avatar',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      },
    );
    return response.data;
  },
};
