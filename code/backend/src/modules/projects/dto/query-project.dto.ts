import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ProjectStatus } from '../../../common/constants/system.constant';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export class QueryProjectDto extends PaginationDto {
  @ApiPropertyOptional({
    example: 'ERP',
    description: 'Từ khóa tìm kiếm theo tên hoặc mã dự án',
  })
  @IsOptional()
  @IsString({ message: 'Search query phải là chuỗi' })
  search?: string;

  @ApiPropertyOptional({
    enum: ProjectStatus,
    description: 'Lọc theo trạng thái dự án (PLANNING, IN_PROGRESS, COMPLETED, ON_HOLD, CANCELLED)',
  })
  @IsOptional()
  @IsEnum(ProjectStatus, { message: 'Trạng thái lọc không hợp lệ' })
  status?: ProjectStatus;
}
