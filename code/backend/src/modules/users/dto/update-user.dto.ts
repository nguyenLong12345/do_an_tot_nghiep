import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, Matches } from 'class-validator';
import { Gender, UserRole } from '../../../common/constants/system.constant';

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
    example: 'Phòng Phát triển Phần mềm',
    description: 'Phòng ban làm việc',
  })
  @IsOptional()
  @IsString({ message: 'Phòng ban phải là chuỗi ký tự' })
  department?: string;

  @ApiPropertyOptional({
    example: 'Senior Fullstack Developer',
    description: 'Chức danh / Vị trí công việc',
  })
  @IsOptional()
  @IsString({ message: 'Vị trí phải là chuỗi ký tự' })
  position?: string;

  @ApiPropertyOptional({
    example: 'Hà Nội, Việt Nam',
    description: 'Địa chỉ liên hệ',
  })
  @IsOptional()
  @IsString({ message: 'Địa chỉ phải là chuỗi ký tự' })
  address?: string;

  @ApiPropertyOptional({
    example: '1995-05-15',
    description: 'Ngày sinh (YYYY-MM-DD)',
  })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Ngày sinh phải theo định dạng YYYY-MM-DD' })
  dateOfBirth?: string;

  @ApiPropertyOptional({
    enum: Gender,
    description: 'Giới tính (MALE, FEMALE, OTHER)',
  })
  @IsOptional()
  @IsEnum(Gender, { message: 'Giới tính không hợp lệ' })
  gender?: Gender;

  @ApiPropertyOptional({
    example: 'Lập trình viên chuyên về kiến trúc hệ thống phân tán và bảo mật.',
    description: 'Mô tả giới thiệu bản thân',
  })
  @IsOptional()
  @IsString({ message: 'Bio phải là chuỗi ký tự' })
  bio?: string;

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
