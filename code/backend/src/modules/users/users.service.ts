import {
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { join } from 'path';
import * as fs from 'fs';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import { QueryUserDto } from './dto/query-user.dto';
import {
  SYSTEM_CONSTANTS,
  UserRole,
  UserStatus,
} from '../../common/constants/system.constant';

export interface PaginatedResult<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

@Injectable()
export class UsersService implements OnApplicationBootstrap {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.seedInitialUsers();
  }

  private async seedInitialUsers(): Promise<void> {
    const count = await this.userRepository.count();
    if (count === 0) {
      this.logger.log('Cơ sở dữ liệu người dùng trống. Đang khởi tạo tài khoản mẫu...');
      const salt = await bcrypt.genSalt(SYSTEM_CONSTANTS.DEFAULT_SALT_ROUNDS);

      const adminPassword = await bcrypt.hash('Admin@123456', salt);
      const pmPassword = await bcrypt.hash('Pm@123456', salt);
      const memberPassword = await bcrypt.hash('Member@123456', salt);

      await this.userRepository.save([
        {
          email: 'admin@htqlcv.com',
          password: adminPassword,
          fullName: 'Quản Trị Viên Hệ Thống',
          phone: '0901234567',
          role: UserRole.ADMIN,
          status: UserStatus.ACTIVE,
        },
        {
          email: 'pm@htqlcv.com',
          password: pmPassword,
          fullName: 'Nguyễn Quản Trị (PM)',
          phone: '0902345678',
          role: UserRole.PM,
          status: UserStatus.ACTIVE,
        },
        {
          email: 'member@htqlcv.com',
          password: memberPassword,
          fullName: 'Trần Lập Trình (Dev)',
          phone: '0903456789',
          role: UserRole.MEMBER,
          status: UserStatus.ACTIVE,
        },
      ]);
      this.logger.log('Đã tạo thành công 3 tài khoản mặc định: Admin, PM, Member.');
    }
  }

  async create(createUserDto: CreateUserDto): Promise<User> {
    const existing = await this.findByEmail(createUserDto.email);
    if (existing) {
      throw new ConflictException('Email đã tồn tại trong hệ thống');
    }

    const rawPassword = createUserDto.password?.trim() || '123456';
    const salt = await bcrypt.genSalt(SYSTEM_CONSTANTS.DEFAULT_SALT_ROUNDS);
    const hashedPassword = await bcrypt.hash(rawPassword, salt);

    const user = this.userRepository.create({
      ...createUserDto,
      password: hashedPassword,
      role: createUserDto.role || UserRole.MEMBER,
      status: UserStatus.ACTIVE,
    });

    const savedUser = await this.userRepository.save(user);
    return this.findOne(savedUser.id);
  }

  async findAll(query: QueryUserDto): Promise<PaginatedResult<User>> {
    const page = query.page && query.page > 0 ? Number(query.page) : 1;
    const limit =
      query.limit && query.limit > 0
        ? Number(query.limit)
        : SYSTEM_CONSTANTS.DEFAULT_LIMIT;
    const skip = (page - 1) * limit;

    const queryBuilder = this.userRepository.createQueryBuilder('user');

    if (query.search) {
      queryBuilder.andWhere(
        '(user.fullName LIKE :search OR user.email LIKE :search)',
        { search: `%${query.search}%` },
      );
    }

    if (query.role) {
      queryBuilder.andWhere('user.role = :role', { role: query.role });
    }

    if (query.status) {
      queryBuilder.andWhere('user.status = :status', { status: query.status });
    }

    queryBuilder.orderBy('user.id', 'DESC').skip(skip).take(limit);

    const [data, totalItems] = await queryBuilder.getManyAndCount();
    const totalPages = Math.ceil(totalItems / limit) || 1;

    return {
      data,
      meta: {
        page,
        limit,
        totalItems,
        totalPages,
      },
    };
  }

  async findOne(id: number): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`Không tìm thấy người dùng với ID ${id}`);
    }
    return user;
  }

  async findByEmail(email: string, selectPassword = false): Promise<User | null> {
    const queryBuilder = this.userRepository
      .createQueryBuilder('user')
      .where('user.email = :email', { email });

    if (selectPassword) {
      queryBuilder.addSelect([
        'user.password',
        'user.resetPasswordToken',
        'user.resetPasswordExpires',
      ]);
    }

    return queryBuilder.getOne();
  }

  async findByResetToken(token: string): Promise<User | null> {
    return this.userRepository
      .createQueryBuilder('user')
      .addSelect(['user.password', 'user.resetPasswordToken', 'user.resetPasswordExpires'])
      .where('user.resetPasswordToken = :token', { token })
      .andWhere('user.resetPasswordExpires > :now', { now: new Date() })
      .getOne();
  }

  async update(id: number, updateUserDto: UpdateUserDto): Promise<User> {
    const user = await this.findOne(id);
    Object.assign(user, updateUserDto);
    return this.userRepository.save(user);
  }

  async updateStatus(id: number, updateStatusDto: UpdateStatusDto): Promise<User> {
    const user = await this.findOne(id);
    user.status = updateStatusDto.status;
    return this.userRepository.save(user);
  }

  async setResetPasswordToken(
    id: number,
    token: string,
    expires: Date,
  ): Promise<void> {
    await this.userRepository.update(id, {
      resetPasswordToken: token,
      resetPasswordExpires: expires,
    });
  }

  async updatePassword(id: number, passwordHash: string): Promise<void> {
    await this.userRepository.update(id, {
      password: passwordHash,
      resetPasswordToken: undefined,
      resetPasswordExpires: undefined,
    });
  }

  async updateAvatar(id: number, avatarUrl: string): Promise<User> {
    const user = await this.findOne(id);
    // Xóa avatar cũ nếu là file cục bộ nằm trong /uploads/avatars/
    if (user.avatarUrl && user.avatarUrl.startsWith('/uploads/avatars/')) {
      try {
        const oldPath = join(process.cwd(), user.avatarUrl.replace(/^\//, ''));
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        this.logger.warn(`Không thể xóa avatar cũ: ${user.avatarUrl} - ${message}`);
      }
    }
    user.avatarUrl = avatarUrl;
    return this.userRepository.save(user);
  }
}
