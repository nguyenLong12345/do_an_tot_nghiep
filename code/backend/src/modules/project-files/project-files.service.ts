import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { join } from 'path';
import * as fs from 'fs';
import { ProjectFile } from './entities/project-file.entity';
import { Project } from '../projects/entities/project.entity';
import { ProjectMember } from '../project-members/entities/project-member.entity';
import { QueryProjectFileDto } from './dto/query-project-file.dto';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import {
  ActivityAction,
  ActivityEntityType,
  NotificationType,
  ProjectMemberRole,
  ReferenceType,
  UserRole,
} from '../../common/constants/system.constant';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';
import { NotificationsService } from '../notifications/notifications.service';

export interface ProjectAccessContext {
  project: Project;
  isManager: boolean;
  isLead: boolean;
  isMember: boolean;
}

export interface FileDownloadResult {
  fileRecord: ProjectFile;
  absolutePath: string;
}

const BYTES_PER_KB = 1024;

@Injectable()
export class ProjectFilesService {
  private readonly logger = new Logger(ProjectFilesService.name);

  constructor(
    @InjectRepository(ProjectFile)
    private readonly fileRepository: Repository<ProjectFile>,
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
    @InjectRepository(ProjectMember)
    private readonly memberRepository: Repository<ProjectMember>,
    private readonly activityLogsService: ActivityLogsService,
    private readonly notificationsService: NotificationsService,
  ) {}

  private async checkProjectAccess(
    projectId: number,
    currentUser: AuthenticatedUser,
  ): Promise<ProjectAccessContext> {
    const project = await this.projectRepository.findOne({
      where: { id: projectId },
      relations: { manager: true },
    });

    if (!project) {
      throw new NotFoundException(`Không tìm thấy dự án có mã ID #${projectId}`);
    }

    if (currentUser.role === UserRole.ADMIN) {
      return { project, isManager: true, isLead: false, isMember: false };
    }

    if (project.managerId === currentUser.id) {
      return { project, isManager: true, isLead: false, isMember: false };
    }

    const member = await this.memberRepository.findOne({
      where: { projectId, userId: currentUser.id },
    });

    if (member) {
      return {
        project,
        isManager: false,
        isLead: member.roleInProject === ProjectMemberRole.LEAD,
        isMember: true,
      };
    }

    throw new ForbiddenException(
      'Bạn không có quyền truy cập vào danh mục tài liệu của dự án này',
    );
  }

  async findAll(
    projectId: number,
    query: QueryProjectFileDto,
    currentUser: AuthenticatedUser,
  ): Promise<ProjectFile[]> {
    await this.checkProjectAccess(projectId, currentUser);

    const queryBuilder = this.fileRepository
      .createQueryBuilder('pf')
      .leftJoinAndSelect('pf.uploader', 'uploader')
      .where('pf.projectId = :projectId', { projectId });

    if (query.search?.trim()) {
      queryBuilder.andWhere('pf.fileName LIKE :search', {
        search: `%${query.search.trim()}%`,
      });
    }

    return queryBuilder.orderBy('pf.createdAt', 'DESC').getMany();
  }

  async uploadFile(
    projectId: number,
    file: Express.Multer.File | undefined,
    currentUser: AuthenticatedUser,
  ): Promise<ProjectFile> {
    await this.checkProjectAccess(projectId, currentUser);

    if (!file) {
      throw new BadRequestException('Vui lòng chọn tệp tin tài liệu hợp lệ để tải lên');
    }

    let originalName = file.originalname;
    try {
      originalName = Buffer.from(file.originalname, 'latin1').toString('utf8');
    } catch {
      originalName = file.originalname;
    }

    const newFile = this.fileRepository.create({
      projectId,
      uploadedBy: currentUser.id,
      fileName: originalName,
      storedName: file.filename,
      fileUrl: `/uploads/projects/${file.filename}`,
      fileSize: file.size,
      mimeType: file.mimetype,
    });

    const saved = await this.fileRepository.save(newFile);

    await this.activityLogsService.log({
      userId: currentUser.id,
      projectId,
      action: ActivityAction.CREATE,
      entityType: ActivityEntityType.FILE,
      entityId: saved.id,
      details: `Tải lên tệp tài liệu "${saved.fileName}" (${Math.round(saved.fileSize / BYTES_PER_KB)} KB)`,
    });

    // Gửi thông báo cho các thành viên trong dự án về tệp tài liệu mới
    const members = await this.memberRepository.find({
      where: { projectId },
    });
    for (const member of members) {
      if (member.userId !== currentUser.id) {
        await this.notificationsService.create({
          userId: member.userId,
          title: 'Tài liệu mới trong dự án',
          content: `${currentUser.fullName} vừa tải lên tệp tài liệu "${saved.fileName}"`,
          type: NotificationType.FILE_UPLOADED,
          referenceType: ReferenceType.PROJECT,
          referenceId: projectId,
        });
      }
    }

    const fileWithUploader = await this.fileRepository.findOne({
      where: { id: saved.id },
      relations: { uploader: true },
    });

    if (!fileWithUploader) {
      return saved;
    }

    return fileWithUploader;
  }

  async getFileForDownload(
    projectId: number,
    fileId: number,
    currentUser: AuthenticatedUser,
  ): Promise<FileDownloadResult> {
    await this.checkProjectAccess(projectId, currentUser);

    const fileRecord = await this.fileRepository.findOne({
      where: { id: fileId, projectId },
      relations: { uploader: true },
    });

    if (!fileRecord) {
      throw new NotFoundException(
        `Không tìm thấy tệp tài liệu có mã ID #${fileId} trong dự án`,
      );
    }

    const absolutePath = join(
      process.cwd(),
      'uploads',
      'projects',
      fileRecord.storedName,
    );

    if (!fs.existsSync(absolutePath)) {
      throw new NotFoundException(
        'Tệp tin vật lý không tồn tại trên hệ thống lưu trữ máy chủ',
      );
    }

    return { fileRecord, absolutePath };
  }

  async remove(
    projectId: number,
    fileId: number,
    currentUser: AuthenticatedUser,
  ): Promise<void> {
    const { isManager, isLead } = await this.checkProjectAccess(
      projectId,
      currentUser,
    );

    const fileRecord = await this.fileRepository.findOne({
      where: { id: fileId, projectId },
    });

    if (!fileRecord) {
      throw new NotFoundException(
        `Không tìm thấy tệp tài liệu có mã ID #${fileId} trong dự án`,
      );
    }

    const isUploader = fileRecord.uploadedBy === currentUser.id;
    if (!isManager && !isLead && !isUploader) {
      throw new ForbiddenException(
        'Bạn không có quyền xóa tệp tài liệu này. Chỉ người tải lên, Trưởng nhóm (LEAD) hoặc Quản lý dự án (PM/Admin) mới có quyền xóa.',
      );
    }

    await this.fileRepository.remove(fileRecord);

    await this.activityLogsService.log({
      userId: currentUser.id,
      projectId,
      action: ActivityAction.DELETE,
      entityType: ActivityEntityType.FILE,
      entityId: fileId,
      details: `Xóa tệp tài liệu "${fileRecord.fileName}"`,
    });

    const absolutePath = join(
      process.cwd(),
      'uploads',
      'projects',
      fileRecord.storedName,
    );

    if (fs.existsSync(absolutePath)) {
      try {
        await fs.promises.unlink(absolutePath);
      } catch (error: unknown) {
        this.logger.warn(
          `Không thể xóa tệp vật lý trên đĩa: ${absolutePath}`,
          error,
        );
      }
    }
  }
}
