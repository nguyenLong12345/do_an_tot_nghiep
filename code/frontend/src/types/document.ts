import type { UserRole } from './auth';

export interface ProjectFile {
  id: number;
  projectId: number;
  uploadedBy: number;
  fileName: string;
  storedName: string;
  fileUrl: string;
  fileSize: number;
  mimeType: string;
  createdAt: string;
  updatedAt: string;
  uploader?: {
    id: number;
    fullName: string;
    email: string;
    avatarUrl?: string;
    role?: UserRole;
  };
}

export interface QueryProjectFileParams {
  search?: string;
}
