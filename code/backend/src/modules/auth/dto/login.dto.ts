import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';
import { SYSTEM_CONSTANTS } from '../../../common/constants/system.constant';

export class LoginDto {
  @ApiProperty({
    example: 'admin@htqlcv.com',
    description: 'Email tài khoản người dùng',
  })
  @IsEmail({}, { message: 'Email không đúng định dạng' })
  @IsNotEmpty({ message: 'Email không được để trống' })
  email: string;

  @ApiProperty({
    example: 'Admin@123456',
    description: 'Mật khẩu đăng nhập',
  })
  @IsString({ message: 'Mật khẩu phải là chuỗi ký tự' })
  @MinLength(SYSTEM_CONSTANTS.MIN_PASSWORD_LENGTH, {
    message: 'Mật khẩu phải từ 6 ký tự trở lên',
  })
  @IsNotEmpty({ message: 'Mật khẩu không được để trống' })
  password: string;
}
