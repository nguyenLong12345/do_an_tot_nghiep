import { apiClient } from '../lib/axios';
import type { ApiResponse } from '../types/api';
import type {
  LoginPayload,
  LoginResponseData,
  ForgotPasswordPayload,
  ResetPasswordPayload,
  ChangePasswordPayload,
  User,
} from '../types/auth';

export const authService = {
  async login(payload: LoginPayload): Promise<ApiResponse<LoginResponseData>> {
    const response = await apiClient.post<ApiResponse<LoginResponseData>>(
      '/auth/login',
      payload,
    );
    return response.data;
  },

  async forgotPassword(
    payload: ForgotPasswordPayload,
  ): Promise<ApiResponse<{ message: string }>> {
    const response = await apiClient.post<ApiResponse<{ message: string }>>(
      '/auth/forgot-password',
      payload,
    );
    return response.data;
  },

  async resetPassword(
    payload: ResetPasswordPayload,
  ): Promise<ApiResponse<{ message: string }>> {
    const response = await apiClient.post<ApiResponse<{ message: string }>>(
      '/auth/reset-password',
      payload,
    );
    return response.data;
  },

  async getMe(): Promise<ApiResponse<User>> {
    const response = await apiClient.get<ApiResponse<User>>('/auth/me');
    return response.data;
  },

  async changePassword(
    payload: ChangePasswordPayload,
  ): Promise<ApiResponse<{ message: string }>> {
    const response = await apiClient.patch<ApiResponse<{ message: string }>>(
      '/auth/change-password',
      payload,
    );
    return response.data;
  },
};
