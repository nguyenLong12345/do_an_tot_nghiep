import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Matches,
} from 'class-validator';
import { ProjectStatus, SYSTEM_CONSTANTS } from '../../../common/constants/system.constant';

export class CreateProjectDto {
  @ApiProperty({
    example: 'Hệ thống Quản lý Dự án B2B',
    description: 'Tên dự án',
    maxLength: SYSTEM_CONSTANTS.MAX_PROJECT_NAME_LENGTH,
  })
  @IsString({ message: 'Tên dự án phải là chuỗi ký tự' })
  @IsNotEmpty({ message: 'Tên dự án không được để trống' })
  @MaxLength(SYSTEM_CONSTANTS.MAX_PROJECT_NAME_LENGTH, {
    message: `Tên dự án tối đa ${SYSTEM_CONSTANTS.MAX_PROJECT_NAME_LENGTH} ký tự`,
  })
  name: string;

  @ApiProperty({
    example: 'PRJ-ERP-2026',
    description: 'Mã định danh dự án (duy nhất)',
    maxLength: SYSTEM_CONSTANTS.MAX_PROJECT_CODE_LENGTH,
  })
  @IsString({ message: 'Mã dự án phải là chuỗi ký tự' })
  @IsNotEmpty({ message: 'Mã dự án không được để trống' })
  @MaxLength(SYSTEM_CONSTANTS.MAX_PROJECT_CODE_LENGTH, {
    message: `Mã dự án tối đa ${SYSTEM_CONSTANTS.MAX_PROJECT_CODE_LENGTH} ký tự`,
  })
  code: string;

  @ApiPropertyOptional({
    example: 'Xây dựng phần mềm quản lý công việc và tiến độ nội bộ doanh nghiệp',
    description: 'Mô tả chi tiết dự án',
  })
  @IsOptional()
  @IsString({ message: 'Mô tả phải là chuỗi ký tự' })
  description?: string;

  @ApiPropertyOptional({
    enum: ProjectStatus,
    default: ProjectStatus.PLANNING,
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
    description: 'ID người quản lý dự án (PM). Nếu PM tự tạo thì mặc định là chính mình.',
  })
  @IsOptional()
  @IsInt({ message: 'Manager ID phải là số nguyên' })
  managerId?: number;
}
