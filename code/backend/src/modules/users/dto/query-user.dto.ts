import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { UserRole, UserStatus } from '../../../common/constants/system.constant';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export class QueryUserDto extends PaginationDto {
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
