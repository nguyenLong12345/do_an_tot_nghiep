import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import {
  ReferenceType,
  UserRole,
} from '../../../common/constants/system.constant';

const MAX_TITLE_LENGTH = 255;

export enum BroadcastTargetType {
  ALL = 'ALL',
  BY_ROLE = 'BY_ROLE',
  BY_PROJECT = 'BY_PROJECT',
  SPECIFIC_USER = 'SPECIFIC_USER',
}

export class BroadcastNotificationDto {
  @ApiProperty({
    example: 'Thông báo bảo trì hệ thống',
    description: 'Tiêu đề thông báo phát ra',
  })
  @IsString({ message: 'Tiêu đề phải là chuỗi ký tự' })
  @IsNotEmpty({ message: 'Tiêu đề không được để trống' })
  @MaxLength(MAX_TITLE_LENGTH, { message: 'Tiêu đề không vượt quá 255 ký tự' })
  title: string;

  @ApiProperty({
    example: 'Hệ thống sẽ tạm dừng hoạt động từ 23:00 để nâng cấp máy chủ.',
    description: 'Nội dung chi tiết thông báo',
  })
  @IsString({ message: 'Nội dung phải là chuỗi ký tự' })
  @IsNotEmpty({ message: 'Nội dung không được để trống' })
  content: string;

  @ApiProperty({
    enum: BroadcastTargetType,
    example: BroadcastTargetType.ALL,
    description: 'Phạm vi gửi thông báo',
  })
  @IsEnum(BroadcastTargetType, { message: 'Phạm vi gửi thông báo không hợp lệ' })
  targetType: BroadcastTargetType;

  @ApiPropertyOptional({
    enum: UserRole,
    example: UserRole.PM,
    description: 'Vai trò người nhận (khi targetType là BY_ROLE)',
  })
  @IsOptional()
  @IsEnum(UserRole, { message: 'Vai trò không hợp lệ' })
  targetRole?: UserRole;

  @ApiPropertyOptional({
    example: 1,
    description: 'ID dự án (khi targetType là BY_PROJECT)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Project ID phải là số nguyên' })
  targetProjectId?: number;

  @ApiPropertyOptional({
    example: 10,
    description: 'ID người dùng cụ thể (khi targetType là SPECIFIC_USER)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'User ID phải là số nguyên' })
  targetUserId?: number;

  @ApiPropertyOptional({
    enum: ReferenceType,
    example: ReferenceType.SYSTEM,
    description: 'Loại tài nguyên liên quan',
  })
  @IsOptional()
  @IsEnum(ReferenceType, { message: 'Loại tài nguyên liên kết không hợp lệ' })
  referenceType?: ReferenceType;

  @ApiPropertyOptional({
    example: 1,
    description: 'ID tài nguyên liên quan',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Reference ID phải là số nguyên' })
  referenceId?: number;
}

export class QueryBroadcastHistoryDto {
  @ApiPropertyOptional({ default: 1, description: 'Số trang' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 10, description: 'Số mục trên một trang' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number;
}

