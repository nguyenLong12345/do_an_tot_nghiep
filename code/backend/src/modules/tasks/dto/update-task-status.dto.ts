import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty } from 'class-validator';
import { TaskStatus } from '../../../common/constants/system.constant';

export class UpdateTaskStatusDto {
  @ApiProperty({
    enum: TaskStatus,
    example: TaskStatus.IN_PROGRESS,
    description: 'Trạng thái mới của thẻ công việc (TODO, IN_PROGRESS, DONE)',
  })
  @IsNotEmpty({ message: 'Trạng thái không được để trống' })
  @IsEnum(TaskStatus, { message: 'Trạng thái công việc không hợp lệ (TODO, IN_PROGRESS, DONE)' })
  status: TaskStatus;
}
