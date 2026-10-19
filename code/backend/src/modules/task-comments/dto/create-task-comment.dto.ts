import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsPositive, IsString, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';
import { SYSTEM_CONSTANTS } from '../../../common/constants/system.constant';

export class CreateTaskCommentDto {
  @ApiProperty({
    description: 'Nội dung bình luận trao đổi công việc',
    example: 'Tôi đã hoàn thành phần giao diện, bạn kiểm tra giúp nhé.',
  })
  @IsString({ message: 'Nội dung bình luận phải là chuỗi ký tự' })
  @IsNotEmpty({ message: 'Nội dung bình luận không được để trống' })
  @MaxLength(SYSTEM_CONSTANTS.MAX_COMMENT_CONTENT_LENGTH, {
    message: `Nội dung bình luận không được vượt quá ${SYSTEM_CONSTANTS.MAX_COMMENT_CONTENT_LENGTH} ký tự`,
  })
  content: string;

  @ApiPropertyOptional({
    description: 'ID bình luận cha nếu đây là phản hồi (reply)',
    example: 1,
  })
  @IsOptional()
  @IsInt({ message: 'Mã bình luận cha phải là số nguyên' })
  @IsPositive({ message: 'Mã bình luận cha phải là số dương' })
  @Type(() => Number)
  parentId?: number;
}
