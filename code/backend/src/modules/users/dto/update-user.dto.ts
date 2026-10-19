import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { UserRole } from '../../../common/constants/system.constant';

export class UpdateUserDto {
  @ApiPropertyOptional({
    example: 'Nguyễn Văn B',
    description: 'Họ và tên đầy đủ',
  })
  @IsOptional()
  @IsString({ message: 'Họ và tên phải là chuỗi ký tự' })
  fullName?: string;

  @ApiPropertyOptional({
    example: '0912345678',
    description: 'Số điện thoại liên hệ',
  })
  @IsOptional()
  @IsString({ message: 'Số điện thoại phải là chuỗi ký tự' })
  phone?: string;

  @ApiPropertyOptional({
    example: 'https://example.com/new-avatar.jpg',
    description: 'Đường dẫn ảnh đại diện',
  })
  @IsOptional()
  @IsString({ message: 'Avatar URL phải là chuỗi' })
  avatarUrl?: string;

  @ApiPropertyOptional({
    enum: UserRole,
    description: 'Vai trò người dùng trong hệ thống (ADMIN, PM, MEMBER)',
  })
  @IsOptional()
  @IsEnum(UserRole, { message: 'Vai trò không hợp lệ (ADMIN, PM, MEMBER)' })
  role?: UserRole;
}
