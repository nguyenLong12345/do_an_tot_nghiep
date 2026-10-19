import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  UseGuards,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { ProjectMembersService } from './project-members.service';
import { ProjectMember } from './entities/project-member.entity';
import { AddProjectMemberDto } from './dto/add-project-member.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import {
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/constants/system.constant';

@ApiTags('Project Members')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('projects/:projectId/members')
export class ProjectMembersController {
  constructor(private readonly projectMembersService: ProjectMembersService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.PM, UserRole.MEMBER)
  @ApiOperation({ summary: 'Lấy danh sách thành viên của dự án' })
  @ApiResponse({ status: 200, description: 'Danh sách thành viên trả về thành công' })
  @ApiResponse({ status: 403, description: 'Không có quyền truy cập dự án' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy dự án' })
  async getMembers(
    @Param('projectId', ParseIntPipe) projectId: number,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<ProjectMember[]> {
    return this.projectMembersService.getMembers(projectId, currentUser);
  }

  @Post()
  @Roles(UserRole.ADMIN, UserRole.PM)
  @ApiOperation({
    summary: 'Thêm thành viên vào dự án (Chỉ Admin hoặc PM quản lý dự án)',
  })
  @ApiResponse({ status: 201, description: 'Thêm thành viên thành công' })
  @ApiResponse({ status: 403, description: 'Không có quyền thêm thành viên' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy dự án hoặc người dùng' })
  @ApiResponse({ status: 409, description: 'Thành viên đã có trong dự án' })
  async addMember(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Body() addMemberDto: AddProjectMemberDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<ProjectMember> {
    return this.projectMembersService.addMember(projectId, addMemberDto, currentUser);
  }

  @Delete(':userId')
  @Roles(UserRole.ADMIN, UserRole.PM)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Xóa thành viên khỏi dự án (Chỉ Admin hoặc PM quản lý dự án)',
  })
  @ApiResponse({ status: 204, description: 'Xóa thành viên thành công' })
  @ApiResponse({ status: 400, description: 'Không thể xóa Quản lý chính (PM)' })
  @ApiResponse({ status: 403, description: 'Không có quyền xóa thành viên' })
  @ApiResponse({ status: 404, description: 'Không tìm thấy dự án hoặc thành viên' })
  async removeMember(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Param('userId', ParseIntPipe) userId: number,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<void> {
    return this.projectMembersService.removeMember(projectId, userId, currentUser);
  }
}
