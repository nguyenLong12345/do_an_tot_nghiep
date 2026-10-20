import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProjectFile } from './entities/project-file.entity';
import { Project } from '../projects/entities/project.entity';
import { ProjectMember } from '../project-members/entities/project-member.entity';
import { ProjectFilesService } from './project-files.service';
import { ProjectFilesController } from './project-files.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([ProjectFile, Project, ProjectMember]),
  ],
  controllers: [ProjectFilesController],
  providers: [ProjectFilesService],
  exports: [ProjectFilesService],
})
export class ProjectFilesModule {}
