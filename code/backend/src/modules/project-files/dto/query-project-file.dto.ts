import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class QueryProjectFileDto {
  @ApiPropertyOptional({
    example: 'bao-cao-srs.pdf',
    description: 'Từ khóa tìm kiếm theo tên tệp tài liệu',
  })
  @IsOptional()
  @IsString({ message: 'Từ khóa tìm kiếm phải là chuỗi ký tự' })
  search?: string;
}
