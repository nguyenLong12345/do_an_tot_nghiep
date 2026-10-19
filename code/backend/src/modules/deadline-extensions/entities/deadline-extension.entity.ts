import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { ExtensionStatus } from '../../../common/constants/system.constant';
import { Task } from '../../tasks/entities/task.entity';
import { User } from '../../users/entities/user.entity';

@Entity('deadline_extensions')
@Index('idx_extensions_task', ['taskId'])
@Index('idx_extensions_status', ['status'])
@Index('idx_extensions_requester', ['requesterId'])
export class DeadlineExtension {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id: number;

  @Column({ name: 'task_id', type: 'int', unsigned: true })
  taskId: number;

  @Column({ name: 'requester_id', type: 'int', unsigned: true })
  requesterId: number;

  @Column({ name: 'reviewer_id', type: 'int', unsigned: true, nullable: true })
  reviewerId?: number;

  @Column({ name: 'current_due_date', type: 'date' })
  currentDueDate: string;

  @Column({ name: 'proposed_due_date', type: 'date' })
  proposedDueDate: string;

  @Column({ type: 'text' })
  reason: string;

  @Column({ type: 'text', nullable: true })
  note?: string;

  @Column({
    type: 'enum',
    enum: ExtensionStatus,
    default: ExtensionStatus.PENDING,
  })
  status: ExtensionStatus;

  @Column({ name: 'reviewed_at', type: 'timestamp', nullable: true })
  reviewedAt?: Date;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  updatedAt: Date;

  @ManyToOne(() => Task, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'task_id' })
  task: Task;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'requester_id' })
  requester: User;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'reviewer_id' })
  reviewer?: User;
}
