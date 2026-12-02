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
import { Project } from '../../projects/entities/project.entity';
import {
  ActivityAction,
  ActivityEntityType,
} from '../../../common/constants/system.constant';

@Entity('activity_logs')
@Index('idx_activity_logs_project_created', ['projectId', 'createdAt'])
@Index('idx_activity_logs_user_created', ['userId', 'createdAt'])
@Index('idx_activity_logs_entity', ['entityType', 'entityId'])
export class ActivityLog {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id: number;

  @Column({ name: 'user_id', type: 'int', unsigned: true })
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'project_id', type: 'int', unsigned: true, nullable: true })
  projectId?: number | null;

  @ManyToOne(() => Project, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'project_id' })
  project?: Project | null;

  @Column({
    type: 'enum',
    enum: ActivityAction,
  })
  action: ActivityAction;

  @Column({
    name: 'entity_type',
    type: 'enum',
    enum: ActivityEntityType,
  })
  entityType: ActivityEntityType;

  @Column({ name: 'entity_id', type: 'int', unsigned: true })
  entityId: number;

  @Column({ type: 'text', nullable: true })
  details?: string | null;

  @Column({ name: 'ip_address', type: 'varchar', length: 45, nullable: true })
  ipAddress?: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
