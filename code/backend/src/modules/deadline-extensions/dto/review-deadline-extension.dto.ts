import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { ExtensionStatus, SYSTEM_CONSTANTS } from '../../../common/constants/system.constant';

export class ReviewDeadlineExtensionDto {
  @ApiProperty({
    description: 'Quyết định phê duyệt hoặc từ chối yêu cầu gia hạn',
    enum: [ExtensionStatus.APPROVED, ExtensionStatus.REJECTED],
    example: ExtensionStatus.APPROVED,
  })
  @IsEnum(ExtensionStatus, {
    message: 'Trạng thái xét duyệt phải là APPROVED hoặc REJECTED',
  })
  @IsNotEmpty({ message: 'Trạng thái xét duyệt không được để trống' })
  status: ExtensionStatus.APPROVED | ExtensionStatus.REJECTED;

  @ApiProperty({
    description: 'Ghi chú hoặc phản hồi từ Quản lý dự án',
    example: 'Đồng ý gia hạn 5 ngày. Đề nghị đẩy nhanh tiến độ kiểm thử.',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Ghi chú phản hồi phải là chuỗi ký tự' })
  @MaxLength(SYSTEM_CONSTANTS.MAX_EXTENSION_NOTE_LENGTH, {
    message: `Ghi chú không được vượt quá ${SYSTEM_CONSTANTS.MAX_EXTENSION_NOTE_LENGTH} ký tự`,
  })
  note?: string;
}
