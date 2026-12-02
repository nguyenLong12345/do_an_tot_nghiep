import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString } from 'class-validator';
import { ProjectStatus } from '../../../common/constants/system.constant';

export class QueryReportDto {
  @ApiPropertyOptional({
    description: 'Lọc báo cáo theo ID dự án cụ thể',
    example: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Project ID phải là số nguyên' })
  projectId?: number;

  @ApiPropertyOptional({
    description: 'Lọc báo cáo theo ID người quản lý dự án (Project Manager)',
    example: 2,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Manager ID phải là số nguyên' })
  managerId?: number;

  @ApiPropertyOptional({
    description: 'Lọc báo cáo theo trạng thái dự án',
    enum: ProjectStatus,
    example: ProjectStatus.IN_PROGRESS,
  })
  @IsOptional()
  @IsEnum(ProjectStatus, { message: 'Trạng thái dự án không hợp lệ' })
  projectStatus?: ProjectStatus;

  @ApiPropertyOptional({
    description: 'Ngày bắt đầu kỳ báo cáo (YYYY-MM-DD)',
    example: '2026-01-01',
  })
  @IsOptional()
  @IsString({ message: 'Ngày bắt đầu phải là chuỗi định dạng YYYY-MM-DD' })
  startDate?: string;

  @ApiPropertyOptional({
    description: 'Ngày kết thúc kỳ báo cáo (YYYY-MM-DD)',
    example: '2026-12-31',
  })
  @IsOptional()
  @IsString({ message: 'Ngày kết thúc phải là chuỗi định dạng YYYY-MM-DD' })
  endDate?: string;
}
