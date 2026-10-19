import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Matches,
} from 'class-validator';
import { ProjectStatus, SYSTEM_CONSTANTS } from '../../../common/constants/system.constant';

export class UpdateProjectDto {
  @ApiPropertyOptional({
    example: 'Hệ thống Quản lý Dự án Doanh Nghiệp (Cập nhật)',
    description: 'Tên dự án',
    maxLength: SYSTEM_CONSTANTS.MAX_PROJECT_NAME_LENGTH,
  })
  @IsOptional()
  @IsString({ message: 'Tên dự án phải là chuỗi ký tự' })
  @MaxLength(SYSTEM_CONSTANTS.MAX_PROJECT_NAME_LENGTH, {
    message: `Tên dự án tối đa ${SYSTEM_CONSTANTS.MAX_PROJECT_NAME_LENGTH} ký tự`,
  })
  name?: string;

  @ApiPropertyOptional({
    example: 'PRJ-ERP-2026',
    description: 'Mã định danh dự án',
    maxLength: SYSTEM_CONSTANTS.MAX_PROJECT_CODE_LENGTH,
  })
  @IsOptional()
  @IsString({ message: 'Mã dự án phải là chuỗi ký tự' })
  @MaxLength(SYSTEM_CONSTANTS.MAX_PROJECT_CODE_LENGTH, {
    message: `Mã dự án tối đa ${SYSTEM_CONSTANTS.MAX_PROJECT_CODE_LENGTH} ký tự`,
  })
  code?: string;

  @ApiPropertyOptional({
    example: 'Cập nhật tài liệu kỹ thuật và thiết kế DB',
    description: 'Mô tả chi tiết dự án',
  })
  @IsOptional()
  @IsString({ message: 'Mô tả phải là chuỗi ký tự' })
  description?: string;

  @ApiPropertyOptional({
    enum: ProjectStatus,
    description: 'Trạng thái dự án (PLANNING, IN_PROGRESS, COMPLETED, ON_HOLD, CANCELLED)',
  })
  @IsOptional()
  @IsEnum(ProjectStatus, { message: 'Trạng thái dự án không hợp lệ' })
  status?: ProjectStatus;

  @ApiPropertyOptional({
    example: '2026-10-01',
    description: 'Ngày bắt đầu dự án (định dạng YYYY-MM-DD)',
  })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Ngày bắt đầu phải theo định dạng YYYY-MM-DD' })
  startDate?: string;

  @ApiPropertyOptional({
    example: '2026-12-31',
    description: 'Hạn hoàn thành dự án (định dạng YYYY-MM-DD)',
  })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Hạn hoàn thành phải theo định dạng YYYY-MM-DD' })
  dueDate?: string;

  @ApiPropertyOptional({
    example: 2,
    description: 'ID người quản lý dự án (PM)',
  })
  @IsOptional()
  @IsInt({ message: 'Manager ID phải là số nguyên' })
  managerId?: number;
}
