import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { SYSTEM_CONSTANTS } from '../../../common/constants/system.constant';

export class CreateDeadlineExtensionDto {
  @ApiProperty({
    description: 'Ngày hạn chót mới đề xuất (YYYY-MM-DD)',
    example: '2026-11-15',
  })
  @IsDateString({}, { message: 'Ngày đề xuất mới phải đúng định dạng YYYY-MM-DD' })
  @IsNotEmpty({ message: 'Ngày đề xuất mới không được để trống' })
  proposedDueDate: string;

  @ApiProperty({
    description: 'Lý do xin gia hạn deadline',
    example: 'Gặp trở ngại kỹ thuật khi tích hợp cổng thanh toán bên thứ ba, cần thêm 5 ngày xử lý.',
  })
  @IsString({ message: 'Lý do xin gia hạn phải là chuỗi ký tự' })
  @IsNotEmpty({ message: 'Lý do xin gia hạn không được để trống' })
  @MaxLength(SYSTEM_CONSTANTS.MAX_EXTENSION_REASON_LENGTH, {
    message: `Lý do không được vượt quá ${SYSTEM_CONSTANTS.MAX_EXTENSION_REASON_LENGTH} ký tự`,
  })
  reason: string;
}
