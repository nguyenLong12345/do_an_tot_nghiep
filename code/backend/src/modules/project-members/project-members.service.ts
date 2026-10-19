import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProjectMember } from './entities/project-member.entity';
import { Project } from '../projects/entities/project.entity';
import { User } from '../users/entities/user.entity';
import { AddProjectMemberDto } from './dto/add-project-member.dto';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import {
  ProjectMemberRole,
  UserRole,
  UserStatus,
} from '../../common/constants/system.constant';

@Injectable()
export class ProjectMembersService {
  constructor(
    @InjectRepository(ProjectMember)
    private readonly memberRepository: Repository<ProjectMember>,
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async getMembers(
    projectId: number,
    currentUser: AuthenticatedUser,
  ): Promise<ProjectMember[]> {
    const project = await this.projectRepository.findOne({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException(`Không tìm thấy dự án có mã ID #${projectId}`);
    }

    // Kiểm tra quyền: Admin hoặc người thuộc dự án
    if (currentUser.role !== UserRole.ADMIN) {
      const isManager = project.managerId === currentUser.id;
      const isMember = await this.memberRepository.findOne({
        where: { projectId, userId: currentUser.id },
      });

      if (!isManager && !isMember) {
        throw new ForbiddenException('Bạn không có quyền xem thành viên của dự án này');
      }
    }

    return this.memberRepository
      .createQueryBuilder('pm')
      .leftJoinAndSelect('pm.user', 'user')
      .where('pm.projectId = :projectId', { projectId })
      .orderBy('pm.roleInProject', 'ASC')
      .addOrderBy('pm.joinedAt', 'ASC')
      .getMany();
  }

  async addMember(
    projectId: number,
    addMemberDto: AddProjectMemberDto,
    currentUser: AuthenticatedUser,
  ): Promise<ProjectMember> {
    const project = await this.projectRepository.findOne({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException(`Không tìm thấy dự án có mã ID #${projectId}`);
    }

    // Quyền: Chỉ Admin hoặc PM phụ trách dự án mới được thêm thành viên
    if (
      currentUser.role !== UserRole.ADMIN &&
      project.managerId !== currentUser.id
    ) {
      throw new ForbiddenException(
        'Chỉ Quản trị viên hoặc Quản lý dự án mới có quyền thêm thành viên',
      );
    }

    const targetUser = await this.userRepository.findOne({
      where: { id: addMemberDto.userId, status: UserStatus.ACTIVE },
    });

    if (!targetUser) {
      throw new NotFoundException(
        `Người dùng #${addMemberDto.userId} không tồn tại hoặc đã bị khóa`,
      );
    }

    const existingMember = await this.memberRepository.findOne({
      where: { projectId, userId: addMemberDto.userId },
    });

    if (existingMember) {
      throw new ConflictException(
        `Thành viên "${targetUser.fullName}" đã tham gia vào dự án này rồi`,
      );
    }

    const member = this.memberRepository.create({
      projectId,
      userId: addMemberDto.userId,
      roleInProject: addMemberDto.roleInProject || ProjectMemberRole.MEMBER,
    });

    const saved = await this.memberRepository.save(member);
    saved.user = targetUser;
    return saved;
  }

  async removeMember(
    projectId: number,
    targetUserId: number,
    currentUser: AuthenticatedUser,
  ): Promise<void> {
    const project = await this.projectRepository.findOne({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException(`Không tìm thấy dự án có mã ID #${projectId}`);
    }

    // Quyền: Chỉ Admin hoặc PM phụ trách dự án mới được gỡ thành viên
    if (
      currentUser.role !== UserRole.ADMIN &&
      project.managerId !== currentUser.id
    ) {
      throw new ForbiddenException(
        'Chỉ Quản trị viên hoặc Quản lý dự án mới có quyền xóa thành viên',
      );
    }

    if (project.managerId === targetUserId) {
      throw new BadRequestException(
        'Không thể xóa Quản lý chính (PM) khỏi dự án',
      );
    }

    const member = await this.memberRepository.findOne({
      where: { projectId, userId: targetUserId },
    });

    if (!member) {
      throw new NotFoundException('Người dùng không phải thành viên của dự án này');
    }

    await this.memberRepository.remove(member);
  }
}
