import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional } from 'class-validator';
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

  @ApiPropertyOptional({
    description: 'Lọc theo ID dự án',
    example: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Project ID phải là số nguyên' })
  projectId?: number;
}
