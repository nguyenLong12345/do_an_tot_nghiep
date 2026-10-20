import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

const MAX_TITLE_LENGTH = 255;

export class CreateRoadmapDto {
  @ApiProperty({
    example: 'Giai đoạn 1: Khảo sát & Thiết kế hệ thống',
    description: 'Tiêu đề giai đoạn phát triển lộ trình',
    maxLength: MAX_TITLE_LENGTH,
  })
  @IsString({ message: 'Tiêu đề giai đoạn phải là chuỗi ký tự' })
  @IsNotEmpty({ message: 'Tiêu đề giai đoạn không được để trống' })
  @MaxLength(MAX_TITLE_LENGTH, {
    message: `Tiêu đề giai đoạn tối đa ${MAX_TITLE_LENGTH} ký tự`,
  })
  title: string;

  @ApiPropertyOptional({
    example: 'Tập trung khảo sát bài toán thực tế, đặc tả Use Case, thiết kế CSDL và Wireframe',
    description: 'Mô tả chi tiết mục tiêu của giai đoạn',
  })
  @IsOptional()
  @IsString({ message: 'Mô tả phải là chuỗi ký tự' })
  description?: string;

  @ApiPropertyOptional({
    example: '2026-10-01',
    description: 'Ngày bắt đầu giai đoạn (YYYY-MM-DD)',
  })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'Ngày bắt đầu phải theo định dạng YYYY-MM-DD',
  })
  startDate?: string;

  @ApiPropertyOptional({
    example: '2026-10-15',
    description: 'Ngày kết thúc giai đoạn (YYYY-MM-DD)',
  })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'Ngày kết thúc phải theo định dạng YYYY-MM-DD',
  })
  endDate?: string;

  @ApiPropertyOptional({
    example: 0,
    description: 'Thứ tự hiển thị của giai đoạn trong lộ trình',
    default: 0,
  })
  @IsOptional()
  @IsInt({ message: 'Thứ tự hiển thị phải là số nguyên' })
  orderIndex?: number;
}
