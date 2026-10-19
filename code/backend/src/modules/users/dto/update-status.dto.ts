import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty } from 'class-validator';
import { UserStatus } from '../../../common/constants/system.constant';

export class UpdateStatusDto {
  @ApiProperty({
    enum: UserStatus,
    example: UserStatus.ACTIVE,
    description: 'Trạng thái tài khoản (ACTIVE, INACTIVE)',
  })
  @IsEnum(UserStatus, { message: 'Trạng thái không hợp lệ (ACTIVE, INACTIVE)' })
  @IsNotEmpty({ message: 'Trạng thái không được để trống' })
  status: UserStatus;
}
