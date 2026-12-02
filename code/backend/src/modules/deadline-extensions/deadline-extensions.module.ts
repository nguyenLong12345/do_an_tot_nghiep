import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DeadlineExtension } from './entities/deadline-extension.entity';
import { Task } from '../tasks/entities/task.entity';
import { Project } from '../projects/entities/project.entity';
import { ProjectMember } from '../project-members/entities/project-member.entity';
import { DeadlineExtensionsService } from './deadline-extensions.service';
import { DeadlineExtensionsController } from './deadline-extensions.controller';

import { NotificationsModule } from '../notifications/notifications.module';
import { ActivityLogsModule } from '../activity-logs/activity-logs.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DeadlineExtension,
      Task,
      Project,
      ProjectMember,
    ]),
    NotificationsModule,
    ActivityLogsModule,
  ],
  controllers: [DeadlineExtensionsController],
  providers: [DeadlineExtensionsService],
  exports: [DeadlineExtensionsService],
})
export class DeadlineExtensionsModule {}
