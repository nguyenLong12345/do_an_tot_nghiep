import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification } from './entities/notification.entity';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { QueryNotificationDto } from './dto/query-notification.dto';
import {
  BroadcastNotificationDto,
  BroadcastTargetType,
  QueryBroadcastHistoryDto,
} from './dto/broadcast-notification.dto';
import { EventsGateway } from '../events/events.gateway';
import { User } from '../users/entities/user.entity';
import { ProjectMember } from '../project-members/entities/project-member.entity';
import { Project } from '../projects/entities/project.entity';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';
import {
  ActivityAction,
  ActivityEntityType,
  NotificationType,
  ReferenceType,
  UserStatus,
} from '../../common/constants/system.constant';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const ZERO_VALUE = 0;
const DEFAULT_RECIPIENT_COUNT = 1;
const ISO_MINUTE_SLICE = 16;

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(ProjectMember)
    private readonly memberRepository: Repository<ProjectMember>,
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
    private readonly eventsGateway: EventsGateway,
    private readonly activityLogsService: ActivityLogsService,
  ) {}

  /**
   * Tạo thông báo mới cho người dùng và phát sự kiện realtime qua Socket.IO
   */
  async create(createDto: CreateNotificationDto): Promise<Notification> {
    const notification = this.notificationRepository.create({
      userId: createDto.userId,
      title: createDto.title,
      content: createDto.content,
      type: createDto.type,
      referenceType: createDto.referenceType,
      referenceId: createDto.referenceId,
      projectId: createDto.projectId || null,
      isRead: false,
    });

    const saved = await this.notificationRepository.save(notification);

    // Phát sự kiện realtime tới room cá nhân user_<userId>
    this.eventsGateway.emitToUser(createDto.userId, 'notification:new', saved);

    return saved;
  }

  /**
   * Admin phát thông báo hệ thống (Broadcast System Notification)
   */
  async broadcast(adminId: number, dto: BroadcastNotificationDto) {
    let targetUserIds: number[] = [];

    switch (dto.targetType) {
      case BroadcastTargetType.ALL: {
        const users = await this.userRepository.find({
          where: { status: UserStatus.ACTIVE },
          select: { id: true },
        });
        targetUserIds = users.map((u) => u.id);
        break;
      }

      case BroadcastTargetType.BY_ROLE: {
        if (!dto.targetRole) {
          throw new BadRequestException('Vui lòng chọn vai trò người nhận');
        }
        const users = await this.userRepository.find({
          where: { role: dto.targetRole, status: UserStatus.ACTIVE },
          select: { id: true },
        });
        targetUserIds = users.map((u) => u.id);
        break;
      }

      case BroadcastTargetType.BY_PROJECT: {
        if (!dto.targetProjectId) {
          throw new BadRequestException('Vui lòng chọn dự án người nhận');
        }
        const project = await this.projectRepository.findOne({
          where: { id: dto.targetProjectId },
          select: { id: true, name: true, managerId: true },
        });
        if (!project) {
          throw new NotFoundException('Dự án không tồn tại');
        }
        const members = await this.memberRepository.find({
          where: { projectId: dto.targetProjectId },
          select: { userId: true },
        });
        const idSet = new Set<number>(members.map((m) => m.userId));
        if (project.managerId) {
          idSet.add(project.managerId);
        }
        // Thêm chính Admin để Admin có bản sao thông báo trong hộp thư cá nhân
        idSet.add(adminId);
        targetUserIds = Array.from(idSet);
        break;
      }

      case BroadcastTargetType.SPECIFIC_USER: {
        if (!dto.targetUserId) {
          throw new BadRequestException('Vui lòng chọn người dùng nhận thông báo');
        }
        const targetUser = await this.userRepository.findOne({
          where: { id: dto.targetUserId },
          select: { id: true, status: true },
        });
        if (!targetUser || targetUser.status !== UserStatus.ACTIVE) {
          throw new NotFoundException('Người dùng không tồn tại hoặc đã bị vô hiệu hóa');
        }
        targetUserIds = [dto.targetUserId];
        break;
      }

      default:
        throw new BadRequestException('Phạm vi gửi không hợp lệ');
    }

    if (targetUserIds.length === ZERO_VALUE) {
      return {
        success: true,
        recipientsCount: ZERO_VALUE,
        message: 'Không tìm thấy người nhận phù hợp',
      };
    }

    const resolvedReferenceType =
      dto.referenceType ||
      (dto.targetType === BroadcastTargetType.BY_PROJECT && dto.targetProjectId
        ? ReferenceType.PROJECT
        : ReferenceType.SYSTEM);
    const resolvedReferenceId =
      dto.referenceId ||
      (dto.targetType === BroadcastTargetType.BY_PROJECT
        ? dto.targetProjectId
        : null);
    const resolvedProjectId =
      dto.targetProjectId ||
      (resolvedReferenceType === ReferenceType.PROJECT
        ? resolvedReferenceId
        : null);

    // Tạo các bản ghi notification cho từng người nhận
    const notifications = targetUserIds.map((userId) =>
      this.notificationRepository.create({
        userId,
        senderId: adminId,
        title: dto.title,
        content: dto.content,
        type: NotificationType.SYSTEM,
        referenceType: resolvedReferenceType,
        referenceId: resolvedReferenceId || null,
        projectId: resolvedProjectId || null,
        isRead: false,
      }),
    );

    const savedList = await this.notificationRepository.save(notifications);

    // Phát sự kiện realtime Socket.IO tới từng cá nhân
    for (const notif of savedList) {
      this.eventsGateway.emitToUser(notif.userId, 'notification:new', notif);
    }

    // Ghi nhật ký audit trail kiểm toán
    await this.activityLogsService.log({
      userId: adminId,
      action: ActivityAction.BROADCAST,
      entityType: ActivityEntityType.SYSTEM,
      entityId: adminId,
      details: `Phát thông báo hệ thống "${dto.title}" tới ${savedList.length} người nhận (${dto.targetType})`,
    });

    return {
      success: true,
      recipientsCount: savedList.length,
      message: `Đã gửi thông báo thành công tới ${savedList.length} người nhận`,
    };
  }

  /**
   * Lấy lịch sử thông báo do Admin phát đi (gom nhóm theo từng đợt phát)
   */
  async getBroadcastHistory(adminId: number, query: QueryBroadcastHistoryDto) {
    const page =
      query.page && query.page > ZERO_VALUE ? Number(query.page) : DEFAULT_PAGE;
    const limit =
      query.limit && query.limit > ZERO_VALUE
        ? Number(query.limit)
        : DEFAULT_LIMIT;

    const allBroadcasts = await this.notificationRepository.find({
      where: { senderId: adminId },
      relations: { sender: true },
      order: { createdAt: 'DESC' },
    });

    // Gom nhóm theo từng đợt phát (cùng tiêu đề, nội dung và thời gian gửi trong vòng 1 phút)
    const groupedMap = new Map<
      string,
      {
        item: Notification;
        count: number;
      }
    >();

    for (const notif of allBroadcasts) {
      const timeKey = notif.createdAt
        ? new Date(notif.createdAt).toISOString().slice(ZERO_VALUE, ISO_MINUTE_SLICE)
        : '';
      const groupKey = `${notif.title}_${notif.content}_${timeKey}`;

      const existing = groupedMap.get(groupKey);
      if (!existing) {
        groupedMap.set(groupKey, {
          item: notif,
          count: DEFAULT_RECIPIENT_COUNT,
        });
      } else {
        existing.count += DEFAULT_RECIPIENT_COUNT;
      }
    }

    const groupedList = Array.from(groupedMap.values()).map(
      ({ item, count }) => ({
        id: item.id,
        title: item.title,
        content: item.content,
        type: item.type,
        referenceType: item.referenceType,
        referenceId: item.referenceId || null,
        recipientsCount: count,
        createdAt: item.createdAt,
        sender: item.sender
          ? {
              id: item.sender.id,
              fullName: item.sender.fullName,
              email: item.sender.email,
              avatarUrl: item.sender.avatarUrl,
            }
          : null,
      }),
    );

    const total = groupedList.length;
    const skip = (page - DEFAULT_PAGE) * limit;
    const items = groupedList.slice(skip, skip + limit);

    return {
      items,
      total,
      page,
      limit,
    };
  }

  /**
   * Lấy danh sách thông báo của người dùng kèm phân trang và số lượng chưa đọc
   */
  async findAll(userId: number, query: QueryNotificationDto) {
    const page = query.page || DEFAULT_PAGE;
    const limit = query.limit || DEFAULT_LIMIT;
    const skip = (page - 1) * limit;

    const queryBuilder = this.notificationRepository
      .createQueryBuilder('notification')
      .leftJoinAndSelect('notification.sender', 'sender')
      .where('notification.userId = :userId', { userId });

    if (query.isRead !== undefined) {
      queryBuilder.andWhere('notification.isRead = :isRead', {
        isRead: query.isRead,
      });
    }

    if (query.type) {
      queryBuilder.andWhere('notification.type = :type', {
        type: query.type,
      });
    }

    queryBuilder
      .orderBy('notification.createdAt', 'DESC')
      .skip(skip)
      .take(limit);

    const [items, total] = await queryBuilder.getManyAndCount();

    const unreadCount = await this.notificationRepository.count({
      where: { userId, isRead: false },
    });

    return {
      items,
      total,
      unreadCount,
      page,
      limit,
    };
  }

  /**
   * Đếm số lượng thông báo chưa đọc của người dùng
   */
  async getUnreadCount(userId: number): Promise<{ unreadCount: number }> {
    const unreadCount = await this.notificationRepository.count({
      where: { userId, isRead: false },
    });
    return { unreadCount };
  }

  /**
   * Đánh dấu một thông báo cụ thể là đã đọc
   */
  async markAsRead(userId: number, id: number): Promise<Notification> {
    const notification = await this.notificationRepository.findOne({
      where: { id, userId },
    });

    if (!notification) {
      throw new NotFoundException(
        'Không tìm thấy thông báo hoặc bạn không có quyền truy cập',
      );
    }

    if (!notification.isRead) {
      notification.isRead = true;
      notification.readAt = new Date();
      return this.notificationRepository.save(notification);
    }

    return notification;
  }

  /**
   * Đánh dấu toàn bộ thông báo của người dùng là đã đọc
   */
  async markAllAsRead(
    userId: number,
  ): Promise<{ success: boolean; affected?: number }> {
    const result = await this.notificationRepository.update(
      { userId, isRead: false },
      { isRead: true, readAt: new Date() },
    );

    return {
      success: true,
      affected: result.affected ?? ZERO_VALUE,
    };
  }

  /**
   * Xóa một thông báo
   */
  async delete(userId: number, id: number): Promise<{ success: boolean }> {
    const notification = await this.notificationRepository.findOne({
      where: { id, userId },
    });

    if (!notification) {
      throw new NotFoundException('Không tìm thấy thông báo cần xóa');
    }

    await this.notificationRepository.remove(notification);
    return { success: true };
  }
}
