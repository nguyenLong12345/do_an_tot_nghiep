import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { UserRole, UserStatus, SYSTEM_CONSTANTS } from '../../../common/constants/system.constant';

export class QueryUserDto {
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
    example: 'nguyen',
    description: 'Từ khóa tìm kiếm theo họ tên hoặc email',
  })
  @IsOptional()
  @IsString({ message: 'Search query phải là chuỗi' })
  search?: string;

  @ApiPropertyOptional({
    enum: UserRole,
    description: 'Lọc theo vai trò (ADMIN, PM, MEMBER)',
  })
  @IsOptional()
  @IsEnum(UserRole, { message: 'Vai trò lọc không hợp lệ' })
  role?: UserRole;

  @ApiPropertyOptional({
    enum: UserStatus,
    description: 'Lọc theo trạng thái tài khoản (ACTIVE, INACTIVE)',
  })
  @IsOptional()
  @IsEnum(UserStatus, { message: 'Trạng thái lọc không hợp lệ' })
  status?: UserStatus;
}
