import { Module } from '@nestjs/common';
import { CommentsService } from './comments.service';
import { CommentsController } from './comments.controller';
import { TasksModule } from '../tasks/tasks.module';
import { BoardsModule } from '../boards/boards.module';
import { ActivitiesModule } from '../activities/activities.module';

@Module({
  imports: [TasksModule, BoardsModule, ActivitiesModule],
  controllers: [CommentsController],
  providers: [CommentsService],
  exports: [CommentsService],
})
export class CommentsModule {}
