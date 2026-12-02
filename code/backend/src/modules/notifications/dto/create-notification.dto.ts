import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import {
  NotificationType,
  ReferenceType,
} from '../../../common/constants/system.constant';

const MAX_TITLE_LENGTH = 255;

export class CreateNotificationDto {
  @ApiProperty({ example: 1, description: 'ID người nhận thông báo' })
  @IsInt({ message: 'User ID phải là số nguyên' })
  userId: number;

  @ApiProperty({
    example: 'Giao việc mới',
    description: 'Tiêu đề thông báo',
  })
  @IsString({ message: 'Tiêu đề phải là chuỗi' })
  @IsNotEmpty({ message: 'Tiêu đề không được để trống' })
  @MaxLength(MAX_TITLE_LENGTH, { message: 'Tiêu đề không vượt quá 255 ký tự' })
  title: string;

  @ApiProperty({
    example: 'Bạn được phân công công việc "Thiết kế CSDL"',
    description: 'Nội dung chi tiết của thông báo',
  })
  @IsString({ message: 'Nội dung phải là chuỗi' })
  @IsNotEmpty({ message: 'Nội dung không được để trống' })
  content: string;

  @ApiProperty({
    enum: NotificationType,
    example: NotificationType.TASK_ASSIGNED,
    description: 'Loại thông báo',
  })
  @IsEnum(NotificationType, { message: 'Loại thông báo không hợp lệ' })
  type: NotificationType;

  @ApiPropertyOptional({
    enum: ReferenceType,
    example: ReferenceType.TASK,
    description: 'Loại đối tượng liên quan',
  })
  @IsOptional()
  @IsEnum(ReferenceType, { message: 'Loại đối tượng liên quan không hợp lệ' })
  referenceType?: ReferenceType;

  @ApiPropertyOptional({
    example: 10,
    description: 'ID đối tượng liên quan (TaskId, ProjectId, etc.)',
  })
  @IsOptional()
  @IsInt({ message: 'Reference ID phải là số nguyên' })
  referenceId?: number;

  @ApiPropertyOptional({
    example: 1,
    description: 'ID dự án liên quan (ProjectId)',
  })
  @IsOptional()
  @IsInt({ message: 'Project ID phải là số nguyên' })
  projectId?: number;
}
