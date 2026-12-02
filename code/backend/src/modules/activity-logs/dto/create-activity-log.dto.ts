import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
} from 'class-validator';
import {
  ActivityAction,
  ActivityEntityType,
} from '../../../common/constants/system.constant';

export class CreateActivityLogDto {
  @ApiProperty({ example: 1, description: 'ID người thực hiện hành động' })
  @IsInt({ message: 'User ID phải là số nguyên' })
  userId: number;

  @ApiPropertyOptional({ example: 1, description: 'ID dự án liên quan' })
  @IsOptional()
  @IsInt({ message: 'Project ID phải là số nguyên' })
  projectId?: number;

  @ApiProperty({
    enum: ActivityAction,
    example: ActivityAction.CREATE,
    description: 'Hành động thực hiện',
  })
  @IsEnum(ActivityAction, { message: 'Hành động không hợp lệ' })
  action: ActivityAction;

  @ApiProperty({
    enum: ActivityEntityType,
    example: ActivityEntityType.TASK,
    description: 'Loại thực thể bị tác động',
  })
  @IsEnum(ActivityEntityType, { message: 'Loại thực thể không hợp lệ' })
  entityType: ActivityEntityType;

  @ApiProperty({ example: 10, description: 'ID của thực thể bị tác động' })
  @IsInt({ message: 'Entity ID phải là số nguyên' })
  entityId: number;

  @ApiPropertyOptional({
    example: 'Tạo công việc mới "Thiết kế CSDL"',
    description: 'Chi tiết hành động',
  })
  @IsOptional()
  @IsString({ message: 'Details phải là chuỗi ký tự' })
  details?: string;

  @ApiPropertyOptional({ example: '127.0.0.1', description: 'Địa chỉ IP' })
  @IsOptional()
  @IsString({ message: 'IP address phải là chuỗi ký tự' })
  ipAddress?: string;
}
