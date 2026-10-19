import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { ExtensionStatus } from '../../../common/constants/system.constant';

export class QueryDeadlineExtensionDto {
  @ApiPropertyOptional({
    description: 'Lọc theo trạng thái yêu cầu gia hạn',
    enum: ExtensionStatus,
    example: ExtensionStatus.PENDING,
  })
  @IsOptional()
  @IsEnum(ExtensionStatus, { message: 'Trạng thái lọc không hợp lệ' })
  status?: ExtensionStatus;
}
