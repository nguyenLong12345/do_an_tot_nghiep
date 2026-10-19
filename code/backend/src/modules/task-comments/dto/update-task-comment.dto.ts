import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { SYSTEM_CONSTANTS } from '../../../common/constants/system.constant';

export class UpdateTaskCommentDto {
  @ApiProperty({
    description: 'Nội dung bình luận sau khi cập nhật',
    example: 'Tôi đã cập nhật lại phần mô tả chi tiết giải pháp.',
  })
  @IsString({ message: 'Nội dung bình luận phải là chuỗi ký tự' })
  @IsNotEmpty({ message: 'Nội dung bình luận không được để trống' })
  @MaxLength(SYSTEM_CONSTANTS.MAX_COMMENT_CONTENT_LENGTH, {
    message: `Nội dung bình luận không được vượt quá ${SYSTEM_CONSTANTS.MAX_COMMENT_CONTENT_LENGTH} ký tự`,
  })
  content: string;
}
