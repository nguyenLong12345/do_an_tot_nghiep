import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import {
  NotificationType,
  ReferenceType,
} from '../../../common/constants/system.constant';

@Entity('notifications')
@Index('idx_notifications_user_read', ['userId', 'isRead'])
@Index('idx_notifications_user_created', ['userId', 'createdAt'])
@Index('idx_notifications_sender', ['senderId'])
@Index('idx_notifications_project', ['projectId'])
export class Notification {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id: number;

  @Column({ name: 'user_id', type: 'int', unsigned: true })
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'sender_id', type: 'int', unsigned: true, nullable: true })
  senderId?: number | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'sender_id' })
  sender?: User | null;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text' })
  content: string;

  @Column({
    type: 'enum',
    enum: NotificationType,
    default: NotificationType.SYSTEM,
  })
  type: NotificationType;

  @Column({
    name: 'reference_type',
    type: 'enum',
    enum: ReferenceType,
    default: ReferenceType.SYSTEM,
  })
  referenceType: ReferenceType;

  @Column({
    name: 'reference_id',
    type: 'int',
    unsigned: true,
    nullable: true,
  })
  referenceId?: number | null;

  @Column({
    name: 'project_id',
    type: 'int',
    unsigned: true,
    nullable: true,
  })
  projectId?: number | null;

  @Column({ name: 'is_read', type: 'boolean', default: false })
  isRead: boolean;

  @Column({ name: 'read_at', type: 'datetime', nullable: true })
  readAt?: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
