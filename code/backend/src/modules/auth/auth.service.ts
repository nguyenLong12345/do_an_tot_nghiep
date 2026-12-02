import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { UsersService } from '../users/users.service';
import { MailService } from '../mail/mail.service';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { User } from '../users/entities/user.entity';
import {
  SYSTEM_CONSTANTS,
  UserStatus,
  ActivityAction,
  ActivityEntityType,
} from '../../common/constants/system.constant';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';

export interface LoginResult {
  accessToken: string;
  user: User;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly mailService: MailService,
    private readonly activityLogsService: ActivityLogsService,
  ) {}

  async login(loginDto: LoginDto): Promise<LoginResult> {
    const user = await this.usersService.findByEmail(loginDto.email, true);

    if (!user) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác');
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác');
    }

    if (user.status === UserStatus.INACTIVE) {
      throw new UnauthorizedException(
        'Tài khoản của bạn đã bị khóa. Vui lòng liên hệ Admin để được hỗ trợ.',
      );
    }

    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    // Ghi nhật ký kiểm toán đăng nhập
    await this.activityLogsService.log({
      userId: user.id,
      action: ActivityAction.LOGIN,
      entityType: ActivityEntityType.AUTH,
      entityId: user.id,
      details: 'Đăng nhập hệ thống thành công',
    });

    // Xóa trường nhạy cảm trước khi trả về
    const cleanUser = await this.usersService.findOne(user.id);

    return {
      accessToken,
      user: cleanUser,
    };
  }

  async forgotPassword(
    forgotPasswordDto: ForgotPasswordDto,
  ): Promise<{ message: string }> {
    const user = await this.usersService.findByEmail(forgotPasswordDto.email);

    if (user && user.status === UserStatus.ACTIVE) {
      const resetToken = crypto
        .randomBytes(SYSTEM_CONSTANTS.RESET_TOKEN_BYTES)
        .toString('hex');
      const expirationMs =
        SYSTEM_CONSTANTS.DEFAULT_TOKEN_EXPIRATION_MINUTES *
        SYSTEM_CONSTANTS.SECONDS_PER_MINUTE *
        SYSTEM_CONSTANTS.MS_PER_SECOND;
      const expiresAt = new Date(Date.now() + expirationMs);

      await this.usersService.setResetPasswordToken(
        user.id,
        resetToken,
        expiresAt,
      );

      await this.mailService.sendPasswordResetEmail(
        user.email,
        user.fullName,
        resetToken,
      );
    }

    return {
      message:
        'Nếu email tồn tại trong hệ thống, hướng dẫn đặt lại mật khẩu đã được gửi đến hòm thư của bạn.',
    };
  }

  async resetPassword(
    resetPasswordDto: ResetPasswordDto,
  ): Promise<{ message: string }> {
    const user = await this.usersService.findByResetToken(
      resetPasswordDto.token,
    );

    if (!user) {
      throw new BadRequestException(
        'Mã token khôi phục không hợp lệ hoặc đã hết hạn.',
      );
    }

    const salt = await bcrypt.genSalt(SYSTEM_CONSTANTS.DEFAULT_SALT_ROUNDS);
    const hashedPassword = await bcrypt.hash(resetPasswordDto.newPassword, salt);

    await this.usersService.updatePassword(user.id, hashedPassword);

    return {
      message:
        'Đặt lại mật khẩu thành công. Bây giờ bạn có thể đăng nhập bằng mật khẩu mới.',
    };
  }

  async changePassword(
    userId: number,
    changePasswordDto: ChangePasswordDto,
  ): Promise<{ message: string }> {
    const user = await this.usersService.findOne(userId);
    const userWithPassword = await this.usersService.findByEmail(
      user.email,
      true,
    );

    if (!userWithPassword) {
      throw new UnauthorizedException('Người dùng không tồn tại');
    }

    const isMatch = await bcrypt.compare(
      changePasswordDto.currentPassword,
      userWithPassword.password,
    );

    if (!isMatch) {
      throw new BadRequestException('Mật khẩu hiện tại không chính xác');
    }

    const salt = await bcrypt.genSalt(SYSTEM_CONSTANTS.DEFAULT_SALT_ROUNDS);
    const newHashedPassword = await bcrypt.hash(
      changePasswordDto.newPassword,
      salt,
    );

    await this.usersService.updatePassword(userId, newHashedPassword);

    await this.activityLogsService.log({
      userId,
      action: ActivityAction.UPDATE,
      entityType: ActivityEntityType.AUTH,
      entityId: userId,
      details: 'Thay đổi mật khẩu tài khoản thành công',
    });

    return {
      message: 'Đổi mật khẩu thành công.',
    };
  }

  async getMe(userId: number): Promise<User> {
    return this.usersService.findOne(userId);
  }
}
