import { apiClient } from '../lib/axios';
import type { ApiResponse } from '../types/api';
import type { ProjectFile, QueryProjectFileParams } from '../types/document';
import type { AxiosProgressEvent } from 'axios';

export const documentService = {
  async getProjectFiles(
    projectId: number,
    params?: QueryProjectFileParams,
  ): Promise<ApiResponse<ProjectFile[]>> {
    const response = await apiClient.get<ApiResponse<ProjectFile[]>>(
      `/projects/${projectId}/files`,
      { params },
    );
    return response.data;
  },

  async uploadProjectFile(
    projectId: number,
    file: File,
    onUploadProgress?: (progressEvent: AxiosProgressEvent) => void,
  ): Promise<ApiResponse<ProjectFile>> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await apiClient.post<ApiResponse<ProjectFile>>(
      `/projects/${projectId}/files`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress,
      },
    );
    return response.data;
  },

  async downloadProjectFile(
    projectId: number,
    fileId: number,
    fileName: string,
  ): Promise<void> {
    const response = await apiClient.get<Blob>(
      `/projects/${projectId}/files/${fileId}/download`,
      {
        responseType: 'blob',
      },
    );

    const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = blobUrl;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    link.parentNode?.removeChild(link);
    window.URL.revokeObjectURL(blobUrl);
  },

  async deleteProjectFile(
    projectId: number,
    fileId: number,
  ): Promise<ApiResponse<null>> {
    const response = await apiClient.delete<ApiResponse<null>>(
      `/projects/${projectId}/files/${fileId}`,
    );
    return response.data;
  },
};
