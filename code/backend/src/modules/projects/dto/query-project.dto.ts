import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { ProjectStatus, SYSTEM_CONSTANTS } from '../../../common/constants/system.constant';

export class QueryProjectDto {
  @ApiPropertyOptional({
    example: 1,
    default: 1,
    description: 'Trang hiện tại (bắt đầu từ 1)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Page phải là số nguyên' })
  @Min(1, { message: 'Page tối thiểu là 1' })
  page?: number = 1;

  @ApiPropertyOptional({
    example: SYSTEM_CONSTANTS.DEFAULT_LIMIT,
    default: SYSTEM_CONSTANTS.DEFAULT_LIMIT,
    description: 'Số lượng phần tử trên một trang',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Limit phải là số nguyên' })
  @Min(1, { message: 'Limit tối thiểu là 1' })
  limit?: number = SYSTEM_CONSTANTS.DEFAULT_LIMIT;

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
