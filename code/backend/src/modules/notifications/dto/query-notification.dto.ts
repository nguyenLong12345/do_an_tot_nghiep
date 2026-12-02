import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import { NotificationType } from '../../../common/constants/system.constant';
import { PaginationDto } from '../../../common/dto/pagination.dto';
import { ToBoolean } from '../../../common/decorators/to-boolean.decorator';

export class QueryNotificationDto extends PaginationDto {
  @ApiPropertyOptional({
    example: false,
    description: 'Lọc theo trạng thái đã đọc (true: đã đọc, false: chưa đọc)',
  })
  @IsOptional()
  @ToBoolean()
  @IsBoolean({ message: 'isRead phải là boolean' })
  isRead?: boolean;

  @ApiPropertyOptional({
    enum: NotificationType,
    description: 'Lọc theo loại thông báo',
  })
  @IsOptional()
  @IsEnum(NotificationType, { message: 'Loại thông báo không hợp lệ' })
  type?: NotificationType;
}
