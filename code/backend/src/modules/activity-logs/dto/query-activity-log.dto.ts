import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDateString, IsEnum, IsInt, IsOptional, IsString } from 'class-validator';
import {
  ActivityAction,
  ActivityEntityType,
} from '../../../common/constants/system.constant';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export class QueryActivityLogDto extends PaginationDto {
  @ApiPropertyOptional({ example: 1, description: 'Lọc theo ID dự án' })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Project ID phải là số nguyên' })
  projectId?: number;

  @ApiPropertyOptional({ example: 1, description: 'Lọc theo ID người thực hiện' })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'User ID phải là số nguyên' })
  userId?: number;

  @ApiPropertyOptional({
    enum: ActivityAction,
    description: 'Lọc theo hành động (CREATE, UPDATE, DELETE, ...)',
  })
  @IsOptional()
  @IsEnum(ActivityAction, { message: 'Hành động không hợp lệ' })
  action?: ActivityAction;

  @ApiPropertyOptional({
    enum: ActivityEntityType,
    description: 'Lọc theo loại thực thể (PROJECT, TASK, MEMBER, FILE, ...)',
  })
  @IsOptional()
  @IsEnum(ActivityEntityType, { message: 'Loại thực thể không hợp lệ' })
  entityType?: ActivityEntityType;

  @ApiPropertyOptional({
    example: 'Cập nhật',
    description: 'Tìm kiếm từ khóa theo diễn giải hành động, tên người dùng hoặc dự án',
  })
  @IsOptional()
  @IsString({ message: 'Search phải là chuỗi ký tự' })
  search?: string;

  @ApiPropertyOptional({
    example: '2026-11-01',
    description: 'Lọc hoạt động từ ngày (ISO date string)',
  })
  @IsOptional()
  @IsDateString({}, { message: 'startDate phải có định dạng ngày hợp lệ' })
  startDate?: string;

  @ApiPropertyOptional({
    example: '2026-11-30',
    description: 'Lọc hoạt động đến ngày (ISO date string)',
  })
  @IsOptional()
  @IsDateString({}, { message: 'endDate phải có định dạng ngày hợp lệ' })
  endDate?: string;

  @ApiPropertyOptional({
    enum: ['ALL', 'USER', 'SECURITY', 'SYSTEM', 'PROJECT'],
    description: 'Phân hệ nhật ký (dành cho Admin): ALL, USER, SECURITY, SYSTEM, PROJECT',
  })
  @IsOptional()
  @IsString({ message: 'Scope phải là chuỗi ký tự' })
  scope?: string;
}
