export const SYSTEM_CONSTANTS = {
  DEFAULT_PORT: 3000,
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  DEFAULT_SALT_ROUNDS: 10,
  DEFAULT_TOKEN_EXPIRATION_MINUTES: 15,
  API_PREFIX: 'api/v1',
  SWAGGER_PATH: 'api/docs',
  MIN_PASSWORD_LENGTH: 6,
  SECURE_SMTP_PORT: 465,
  RESET_TOKEN_BYTES: 32,
  SECONDS_PER_MINUTE: 60,
  MS_PER_SECOND: 1000,
  MAX_PROJECT_NAME_LENGTH: 255,
  MAX_PROJECT_CODE_LENGTH: 50,
  MAX_TASK_TITLE_LENGTH: 255,
  MAX_COMMENT_CONTENT_LENGTH: 3000,
  MAX_EXTENSION_REASON_LENGTH: 2000,
  MAX_EXTENSION_NOTE_LENGTH: 1000,
  MAX_AVATAR_SIZE_BYTES: 5242880,
  AVATAR_RANDOM_SUFFIX_MAX: 1000000000,
} as const;

export enum UserRole {
  ADMIN = 'ADMIN',
  PM = 'PM',
  MEMBER = 'MEMBER',
}

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}

export enum Gender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  OTHER = 'OTHER',
}

export enum ProjectStatus {
  PLANNING = 'PLANNING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  ON_HOLD = 'ON_HOLD',
  CANCELLED = 'CANCELLED',
}

export enum TaskStatus {
  TODO = 'TODO',
  IN_PROGRESS = 'IN_PROGRESS',
  DONE = 'DONE',
}

export enum TaskPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

export enum MilestoneStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
}

export enum ExtensionStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export enum ProjectMemberRole {
  LEAD = 'LEAD',
  MEMBER = 'MEMBER',
}

export enum NotificationType {
  TASK_CREATED = 'TASK_CREATED',
  TASK_ASSIGNED = 'TASK_ASSIGNED',
  TASK_UPDATED = 'TASK_UPDATED',
  TASK_STATUS_CHANGED = 'TASK_STATUS_CHANGED',
  DEADLINE_CHANGED = 'DEADLINE_CHANGED',
  DEADLINE_REQUEST = 'DEADLINE_REQUEST',
  DEADLINE_APPROVED = 'DEADLINE_APPROVED',
  DEADLINE_REJECTED = 'DEADLINE_REJECTED',
  COMMENT_ADDED = 'COMMENT_ADDED',
  COMMENT_REPLIED = 'COMMENT_REPLIED',
  PROJECT_MEMBER_ADDED = 'PROJECT_MEMBER_ADDED',
  PROJECT_MEMBER_REMOVED = 'PROJECT_MEMBER_REMOVED',
  PROJECT_UPDATED = 'PROJECT_UPDATED',
  FILE_UPLOADED = 'FILE_UPLOADED',
  TASK_OVERDUE = 'TASK_OVERDUE',
  SYSTEM = 'SYSTEM',
}

export enum ReferenceType {
  TASK = 'TASK',
  PROJECT = 'PROJECT',
  EXTENSION = 'EXTENSION',
  SYSTEM = 'SYSTEM',
}

export enum ActivityAction {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  STATUS_CHANGE = 'STATUS_CHANGE',
  ASSIGN = 'ASSIGN',
  APPROVE = 'APPROVE',
  REJECT = 'REJECT',
  LOGIN = 'LOGIN',
  LOCK = 'LOCK',
  UNLOCK = 'UNLOCK',
  BROADCAST = 'BROADCAST',
}

export enum ActivityEntityType {
  PROJECT = 'PROJECT',
  TASK = 'TASK',
  EXTENSION = 'EXTENSION',
  MEMBER = 'MEMBER',
  COMMENT = 'COMMENT',
  ROADMAP = 'ROADMAP',
  MILESTONE = 'MILESTONE',
  USER = 'USER',
  FILE = 'FILE',
  SYSTEM = 'SYSTEM',
  AUTH = 'AUTH',
}

const MAX_FILE_SIZE_BYTES = 20971520; // 20MB

export const FILE_UPLOAD_CONFIG = {
  MAX_FILE_SIZE: MAX_FILE_SIZE_BYTES,
  UPLOAD_DESTINATION: './uploads/projects',
  ALLOWED_MIME_TYPES: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'image/png',
    'image/jpeg',
    'image/webp',
    'application/zip',
    'application/x-zip-compressed',
    'application/x-rar-compressed',
    'text/plain',
    'text/csv',
  ],
} as const;
