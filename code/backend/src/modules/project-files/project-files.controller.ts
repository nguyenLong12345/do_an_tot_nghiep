import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  UseGuards,
  ParseIntPipe,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  HttpCode,
  HttpStatus,
  Res,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import type { Request, Response } from 'express';
import { join, extname } from 'path';
import * as fs from 'fs';
import { ProjectFilesService } from './project-files.service';
import { ProjectFile } from './entities/project-file.entity';
import { QueryProjectFileDto } from './dto/query-project-file.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import {
  FILE_UPLOAD_CONFIG,
  SYSTEM_CONSTANTS,
  UserRole,
} from '../../common/constants/system.constant';

@ApiTags('Project Files')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('projects/:projectId/files')
export class ProjectFilesController {
  constructor(private readonly projectFilesService: ProjectFilesService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.PM, UserRole.MEMBER)
  @ApiOperation({ summary: 'Lấy danh sách tệp tài liệu của dự án' })
  @ApiResponse({ status: 200, description: 'Danh sách tệp tài liệu trả về thành công' })
  @ApiResponse({ status: 403, description: 'Không có quyền truy cập vào dự án' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy dự án' })
  async getFiles(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Query() query: QueryProjectFileDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<ProjectFile[]> {
    return this.projectFilesService.findAll(projectId, query, currentUser);
  }

  @Post()
  @Roles(UserRole.ADMIN, UserRole.PM, UserRole.MEMBER)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (
          _req: Request,
          _file: Express.Multer.File,
          cb: (error: Error | null, destination: string) => void,
        ) => {
          const uploadPath = join(process.cwd(), 'uploads', 'projects');
          if (!fs.existsSync(uploadPath)) {
            fs.mkdirSync(uploadPath, { recursive: true });
          }
          cb(null, uploadPath);
        },
        filename: (
          req: Request,
          file: Express.Multer.File,
          cb: (error: Error | null, filename: string) => void,
        ) => {
          const uniqueSuffix =
            Date.now() +
            '-' +
            Math.round(Math.random() * SYSTEM_CONSTANTS.AVATAR_RANDOM_SUFFIX_MAX);
          const ext = extname(file.originalname).toLowerCase();
          const projectId = req.params?.projectId || 'unknown';
          cb(null, `proj-${projectId}-${uniqueSuffix}${ext}`);
        },
      }),
      limits: { fileSize: FILE_UPLOAD_CONFIG.MAX_FILE_SIZE },
      fileFilter: (
        _req: Request,
        file: Express.Multer.File,
        cb: (error: Error | null, acceptFile: boolean) => void,
      ) => {
        const allowedTypes: readonly string[] = FILE_UPLOAD_CONFIG.ALLOWED_MIME_TYPES;
        if (!allowedTypes.includes(file.mimetype.toLowerCase())) {
          return cb(
            new BadRequestException(
              'Định dạng tệp không được hỗ trợ! Hệ thống chỉ chấp nhận tài liệu PDF, Office (Word, Excel, PowerPoint), hình ảnh và file nén zip/rar.',
            ),
            false,
          );
        }
        cb(null, true);
      },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiOperation({ summary: 'Tải lên tài liệu đính kèm vào dự án' })
  @ApiResponse({ status: 201, description: 'Tải tệp tài liệu thành công' })
  @ApiResponse({ status: 400, description: 'Tệp không hợp lệ hoặc vượt quá dung lượng tối đa (20MB)' })
  @ApiResponse({ status: 403, description: 'Không có quyền tải tệp vào dự án' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy dự án' })
  async uploadFile(
    @Param('projectId', ParseIntPipe) projectId: number,
    @CurrentUser() currentUser: AuthenticatedUser,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<ProjectFile> {
    if (!file) {
      throw new BadRequestException('Vui lòng chọn tệp tin hợp lệ để tải lên');
    }
    return this.projectFilesService.uploadFile(projectId, file, currentUser);
  }

  @Get(':fileId/download')
  @Roles(UserRole.ADMIN, UserRole.PM, UserRole.MEMBER)
  @ApiOperation({ summary: 'Tải xuống tệp tài liệu gốc' })
  @ApiResponse({ status: 200, description: 'Tải file thành công dạng nhị phân' })
  @ApiResponse({ status: 403, description: 'Không có quyền tải tệp' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy tệp tài liệu' })
  async downloadFile(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Param('fileId', ParseIntPipe) fileId: number,
    @CurrentUser() currentUser: AuthenticatedUser,
    @Res() res: Response,
  ): Promise<void> {
    const { fileRecord, absolutePath } =
      await this.projectFilesService.getFileForDownload(
        projectId,
        fileId,
        currentUser,
      );

    const encodedFileName = encodeURIComponent(fileRecord.fileName);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodedFileName}"; filename*=UTF-8''${encodedFileName}`,
    );

    res.download(absolutePath, fileRecord.fileName, (err) => {
      if (err && !res.headersSent) {
        res.status(HttpStatus.INTERNAL_SERVER_ERROR).send('Lỗi khi truyền tải tệp tin');
      }
    });
  }

  @Delete(':fileId')
  @Roles(UserRole.ADMIN, UserRole.PM, UserRole.MEMBER)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Xóa tệp tài liệu khỏi dự án' })
  @ApiResponse({ status: 204, description: 'Xóa tài liệu thành công' })
  @ApiResponse({ status: 403, description: 'Không có quyền xóa tệp tài liệu này' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy dự án hoặc tệp tài liệu' })
  async remove(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Param('fileId', ParseIntPipe) fileId: number,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<void> {
    return this.projectFilesService.remove(projectId, fileId, currentUser);
  }
}
