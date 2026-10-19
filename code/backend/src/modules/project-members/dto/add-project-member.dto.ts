import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsNotEmpty, IsOptional } from 'class-validator';
import { ProjectMemberRole } from '../../../common/constants/system.constant';

export class AddProjectMemberDto {
  @ApiProperty({
    example: 3,
    description: 'ID của tài khoản người dùng được gán vào dự án',
  })
  @IsInt({ message: 'User ID phải là số nguyên' })
  @IsNotEmpty({ message: 'User ID không được để trống' })
  userId: number;

  @ApiPropertyOptional({
    enum: ProjectMemberRole,
    default: ProjectMemberRole.MEMBER,
    description: 'Vai trò trong dự án (LEAD hoặc MEMBER)',
  })
  @IsOptional()
  @IsEnum(ProjectMemberRole, { message: 'Vai trò trong dự án không hợp lệ (LEAD, MEMBER)' })
  roleInProject?: ProjectMemberRole;
}
