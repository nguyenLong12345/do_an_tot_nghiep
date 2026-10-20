import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { MilestoneStatus } from '../../../common/constants/system.constant';
import { Project } from '../../projects/entities/project.entity';
import { Roadmap } from '../../roadmaps/entities/roadmap.entity';
import { Task } from '../../tasks/entities/task.entity';

@Entity('milestones')
@Index('idx_milestones_project_due', ['projectId', 'dueDate'])
@Index('idx_milestones_roadmap', ['roadmapId'])
export class Milestone {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id: number;

  @Column({ name: 'project_id', type: 'int', unsigned: true })
  projectId: number;

  @Column({ name: 'roadmap_id', type: 'int', unsigned: true, nullable: true })
  roadmapId?: number;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ name: 'due_date', type: 'date' })
  dueDate: string;

  @Column({
    type: 'enum',
    enum: MilestoneStatus,
    default: MilestoneStatus.PENDING,
  })
  status: MilestoneStatus;

  @ManyToOne(() => Project, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_id' })
  project: Project;

  @ManyToOne(() => Roadmap, (roadmap) => roadmap.milestones, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({ name: 'roadmap_id' })
  roadmap?: Roadmap;

  @OneToMany(() => Task, (task) => task.milestone)
  tasks: Task[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  updatedAt: Date;
}
