import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Min } from 'class-validator';
import { SYSTEM_CONSTANTS } from '../constants/system.constant';

export class PaginationDto {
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
}
