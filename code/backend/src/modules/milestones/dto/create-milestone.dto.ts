import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { MilestoneStatus } from '../../../common/constants/system.constant';

const MAX_TITLE_LENGTH = 255;

export class CreateMilestoneDto {
  @ApiProperty({
    example: 'Hoàn thành bàn giao UAT Sprint 1',
    description: 'Tiêu đề cột mốc bàn giao',
    maxLength: MAX_TITLE_LENGTH,
  })
  @IsString({ message: 'Tiêu đề cột mốc phải là chuỗi ký tự' })
  @IsNotEmpty({ message: 'Tiêu đề cột mốc không được để trống' })
  @MaxLength(MAX_TITLE_LENGTH, {
    message: `Tiêu đề cột mốc tối đa ${MAX_TITLE_LENGTH} ký tự`,
  })
  title: string;

  @ApiPropertyOptional({
    example: 'Khách hàng nghiệm thu luồng Authentication, User Management và Projects',
    description: 'Mô tả chi tiết sản phẩm / tiêu chí bàn giao',
  })
  @IsOptional()
  @IsString({ message: 'Mô tả phải là chuỗi ký tự' })
  description?: string;

  @ApiProperty({
    example: '2026-10-25',
    description: 'Hạn bàn giao cột mốc (YYYY-MM-DD)',
  })
  @IsNotEmpty({ message: 'Hạn bàn giao cột mốc không được để trống' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'Hạn bàn giao phải theo định dạng YYYY-MM-DD',
  })
  dueDate: string;

  @ApiPropertyOptional({
    example: 1,
    description: 'ID giai đoạn lộ trình (Roadmap Phase) mà cột mốc trực thuộc (nếu có)',
  })
  @IsOptional()
  @IsInt({ message: 'Roadmap ID phải là số nguyên' })
  roadmapId?: number;

  @ApiPropertyOptional({
    enum: MilestoneStatus,
    default: MilestoneStatus.PENDING,
    description: 'Trạng thái cột mốc (PENDING, IN_PROGRESS, COMPLETED)',
  })
  @IsOptional()
  @IsEnum(MilestoneStatus, { message: 'Trạng thái cột mốc không hợp lệ' })
  status?: MilestoneStatus;
}
