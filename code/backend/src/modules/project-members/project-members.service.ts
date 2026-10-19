import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
  Logger,
  OnApplicationBootstrap,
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
export class ProjectMembersService implements OnApplicationBootstrap {
  private readonly logger = new Logger(ProjectMembersService.name);

  constructor(
    @InjectRepository(ProjectMember)
    private readonly memberRepository: Repository<ProjectMember>,
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    // Tự động dọn dẹp các tài khoản Admin khỏi bảng project_members
    // vì Admin mặc định có toàn quyền trên toàn hệ thống và không tham gia với tư cách thành viên dự án
    const adminUsers = await this.userRepository.find({
      where: { role: UserRole.ADMIN },
    });
    if (adminUsers.length > 0) {
      const adminIds = adminUsers.map((u) => u.id);
      const deleteResult = await this.memberRepository
        .createQueryBuilder()
        .delete()
        .from(ProjectMember)
        .where('userId IN (:...adminIds)', { adminIds })
        .execute();
      if (deleteResult.affected && deleteResult.affected > 0) {
        this.logger.log(
          `Đã dọn dẹp ${deleteResult.affected} bản ghi Admin khỏi danh sách thành viên dự án (project_members).`,
        );
      }
    }
  }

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
      .andWhere('(user.role IS NULL OR user.role != :adminRole)', {
        adminRole: UserRole.ADMIN,
      })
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

    // Nghiệp vụ: Loại bỏ Admin khỏi danh sách thêm vào dự án
    if (targetUser.role === UserRole.ADMIN) {
      throw new BadRequestException(
        'Không thể thêm Quản trị viên hệ thống làm thành viên dự án. Quản trị viên mặc định đã có toàn quyền trên mọi dự án.',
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

    // Tự động phân cấp vai trò trong dự án: PM nhận vai trò LEAD, Member nhận vai trò MEMBER
    const autoRole =
      targetUser.role === UserRole.PM
        ? ProjectMemberRole.LEAD
        : ProjectMemberRole.MEMBER;

    const member = this.memberRepository.create({
      projectId,
      userId: addMemberDto.userId,
      roleInProject: autoRole,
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
