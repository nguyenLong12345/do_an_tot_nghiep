import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString } from 'class-validator';
import {
  TaskPriority,
  TaskStatus,
} from '../../../common/constants/system.constant';

export class QueryTaskDto {
  @ApiPropertyOptional({
    example: 'database',
    description: 'Từ khóa tìm kiếm theo tiêu đề hoặc mô tả công việc',
  })
  @IsOptional()
  @IsString({ message: 'Search query phải là chuỗi' })
  search?: string;

  @ApiPropertyOptional({
    enum: TaskStatus,
    description: 'Lọc theo trạng thái công việc (TODO, IN_PROGRESS, DONE)',
  })
  @IsOptional()
  @IsEnum(TaskStatus, { message: 'Trạng thái lọc không hợp lệ' })
  status?: TaskStatus;

  @ApiPropertyOptional({
    enum: TaskPriority,
    description: 'Lọc theo độ ưu tiên (LOW, MEDIUM, HIGH, URGENT)',
  })
  @IsOptional()
  @IsEnum(TaskPriority, { message: 'Độ ưu tiên lọc không hợp lệ' })
  priority?: TaskPriority;

  @ApiPropertyOptional({
    example: 3,
    description: 'Lọc theo ID người được giao việc (Assignee)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Assignee ID phải là số nguyên' })
  assigneeId?: number;

  @ApiPropertyOptional({
    example: 1,
    description: 'Lọc theo ID cột mốc (Milestone)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Milestone ID phải là số nguyên' })
  milestoneId?: number;
}
