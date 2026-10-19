import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { UserRole, SYSTEM_CONSTANTS } from '../../../common/constants/system.constant';

export class CreateUserDto {
  @ApiProperty({
    example: 'user@example.com',
    description: 'Email đăng nhập của người dùng',
  })
  @IsEmail({}, { message: 'Email không đúng định dạng' })
  @IsNotEmpty({ message: 'Email không được để trống' })
  email: string;

  @ApiProperty({
    example: 'Password@123',
    description: 'Mật khẩu khởi tạo (tối thiểu 6 ký tự)',
  })
  @IsString({ message: 'Mật khẩu phải là chuỗi ký tự' })
  @MinLength(SYSTEM_CONSTANTS.MIN_PASSWORD_LENGTH, {
    message: 'Mật khẩu phải có tối thiểu 6 ký tự',
  })
  @IsNotEmpty({ message: 'Mật khẩu không được để trống' })
  password: string;

  @ApiProperty({
    example: 'Nguyễn Văn A',
    description: 'Họ và tên đầy đủ',
  })
  @IsString({ message: 'Họ và tên phải là chuỗi ký tự' })
  @IsNotEmpty({ message: 'Họ và tên không được để trống' })
  fullName: string;

  @ApiPropertyOptional({
    example: '0987654321',
    description: 'Số điện thoại liên hệ',
  })
  @IsOptional()
  @IsString({ message: 'Số điện thoại phải là chuỗi ký tự' })
  phone?: string;

  @ApiPropertyOptional({
    enum: UserRole,
    default: UserRole.MEMBER,
    description: 'Vai trò người dùng trong hệ thống (ADMIN, PM, MEMBER)',
  })
  @IsOptional()
  @IsEnum(UserRole, { message: 'Vai trò không hợp lệ (ADMIN, PM, MEMBER)' })
  role?: UserRole;

  @ApiPropertyOptional({
    example: 'https://example.com/avatar.jpg',
    description: 'Đường dẫn ảnh đại diện',
  })
  @IsOptional()
  @IsString({ message: 'Avatar URL phải là chuỗi' })
  avatarUrl?: string;
}
