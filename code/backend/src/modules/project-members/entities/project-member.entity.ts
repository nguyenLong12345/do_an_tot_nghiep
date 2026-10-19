import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
  Index,
} from 'typeorm';
import { ProjectMemberRole } from '../../../common/constants/system.constant';
import { User } from '../../users/entities/user.entity';
import { Project } from '../../projects/entities/project.entity';

@Entity('project_members')
@Unique('uk_project_user', ['projectId', 'userId'])
export class ProjectMember {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id: number;

  @Column({ name: 'project_id', type: 'int', unsigned: true })
  @Index('idx_pm_project')
  projectId: number;

  @Column({ name: 'user_id', type: 'int', unsigned: true })
  @Index('idx_pm_user')
  userId: number;

  @Column({
    name: 'role_in_project',
    type: 'enum',
    enum: ProjectMemberRole,
    default: ProjectMemberRole.MEMBER,
  })
  roleInProject: ProjectMemberRole;

  @ManyToOne(() => Project, (project) => project.members, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_id' })
  project: Project;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @CreateDateColumn({ name: 'joined_at', type: 'timestamp' })
  joinedAt: Date;
}
