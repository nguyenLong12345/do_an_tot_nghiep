import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Matches,
} from 'class-validator';
import {
  TaskPriority,
  TaskStatus,
  SYSTEM_CONSTANTS,
} from '../../../common/constants/system.constant';

export class UpdateTaskDto {
  @ApiPropertyOptional({
    example: 'Cập nhật tài liệu thiết kế và DTO validation',
    description: 'Tiêu đề công việc',
    maxLength: SYSTEM_CONSTANTS.MAX_TASK_TITLE_LENGTH,
  })
  @IsOptional()
  @IsString({ message: 'Tiêu đề công việc phải là chuỗi ký tự' })
  @MaxLength(SYSTEM_CONSTANTS.MAX_TASK_TITLE_LENGTH, {
    message: `Tiêu đề công việc tối đa ${SYSTEM_CONSTANTS.MAX_TASK_TITLE_LENGTH} ký tự`,
  })
  title?: string;

  @ApiPropertyOptional({
    example: 'Bổ sung Swagger ApiProperty cho tất cả các trường',
    description: 'Mô tả chi tiết nội dung công việc',
  })
  @IsOptional()
  @IsString({ message: 'Mô tả phải là chuỗi ký tự' })
  description?: string;

  @ApiPropertyOptional({
    enum: TaskPriority,
    description: 'Mức độ ưu tiên (LOW, MEDIUM, HIGH, URGENT)',
  })
  @IsOptional()
  @IsEnum(TaskPriority, { message: 'Độ ưu tiên không hợp lệ' })
  priority?: TaskPriority;

  @ApiPropertyOptional({
    enum: TaskStatus,
    description: 'Trạng thái công việc (TODO, IN_PROGRESS, DONE)',
  })
  @IsOptional()
  @IsEnum(TaskStatus, { message: 'Trạng thái công việc không hợp lệ' })
  status?: TaskStatus;

  @ApiPropertyOptional({
    example: [1],
    description: 'Danh sách ID người được phân công thực hiện (hỗ trợ nhiều người)',
    type: [Number],
  })
  @IsOptional()
  @IsArray({ message: 'Danh sách assigneeIds phải là một mảng' })
  @IsInt({ each: true, message: 'Mỗi phần tử trong assigneeIds phải là số nguyên' })
  assigneeIds?: number[];

  @ApiPropertyOptional({
    example: 3,
    description: 'ID người được phân công thực hiện (Assignee)',
  })
  @IsOptional()
  @IsInt({ message: 'Assignee ID phải là số nguyên' })
  assigneeId?: number;

  @ApiPropertyOptional({
    example: 1,
    description: 'ID cột mốc phát triển (Milestone nếu có)',
  })
  @IsOptional()
  @IsInt({ message: 'Milestone ID phải là số nguyên' })
  milestoneId?: number;

  @ApiPropertyOptional({
    example: '2026-10-10',
    description: 'Ngày bắt đầu công việc (YYYY-MM-DD hoặc null để xóa)',
    nullable: true,
  })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Ngày bắt đầu phải theo định dạng YYYY-MM-DD' })
  startDate?: string | null;

  @ApiPropertyOptional({
    example: '2026-10-15',
    description: 'Hạn hoàn thành công việc (YYYY-MM-DD hoặc null để xóa)',
    nullable: true,
  })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Hạn chót phải theo định dạng YYYY-MM-DD' })
  dueDate?: string | null;
}
