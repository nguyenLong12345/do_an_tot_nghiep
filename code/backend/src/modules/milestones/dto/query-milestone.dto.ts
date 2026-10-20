import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional } from 'class-validator';
import { MilestoneStatus } from '../../../common/constants/system.constant';

export class QueryMilestoneDto {
  @ApiPropertyOptional({
    example: 1,
    description: 'Lọc theo ID giai đoạn lộ trình (Roadmap ID)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Roadmap ID phải là số nguyên' })
  roadmapId?: number;

  @ApiPropertyOptional({
    enum: MilestoneStatus,
    description: 'Lọc theo trạng thái cột mốc (PENDING, IN_PROGRESS, COMPLETED)',
  })
  @IsOptional()
  @IsEnum(MilestoneStatus, { message: 'Trạng thái lọc không hợp lệ' })
  status?: MilestoneStatus;
}
