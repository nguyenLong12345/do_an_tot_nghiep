import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import appConfig from './config/app.config';
import { typeOrmAsyncConfig } from './database/typeorm.config';
import { AppController } from './app.controller';
import { AppService } from './app.service';

import { UsersModule } from './modules/users/users.module';
import { AuthModule } from './modules/auth/auth.module';
import { MailModule } from './modules/mail/mail.module';
import { ProjectsModule } from './modules/projects/projects.module';
import { ProjectMembersModule } from './modules/project-members/project-members.module';
import { TasksModule } from './modules/tasks/tasks.module';
import { TaskCommentsModule } from './modules/task-comments/task-comments.module';
import { DeadlineExtensionsModule } from './modules/deadline-extensions/deadline-extensions.module';
import { EventsModule } from './modules/events/events.module';
import { ProjectFilesModule } from './modules/project-files/project-files.module';
import { RoadmapsModule } from './modules/roadmaps/roadmaps.module';
import { MilestonesModule } from './modules/milestones/milestones.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { ActivityLogsModule } from './modules/activity-logs/activity-logs.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { ReportsModule } from './modules/reports/reports.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig],
    }),
    TypeOrmModule.forRootAsync(typeOrmAsyncConfig),
    UsersModule,
    AuthModule,
    MailModule,
    ProjectsModule,
    ProjectMembersModule,
    TasksModule,
    TaskCommentsModule,
    DeadlineExtensionsModule,
    EventsModule,
    ProjectFilesModule,
    RoadmapsModule,
    MilestonesModule,
    NotificationsModule,
    ActivityLogsModule,
    DashboardModule,
    ReportsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
