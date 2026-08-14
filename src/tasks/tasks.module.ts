import { Module } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { TasksController } from './tasks.controller';
import { BoardsModule } from '../boards/boards.module';
import  { ColumnsModule } from '../columns/columns.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [BoardsModule, ColumnsModule, NotificationsModule],
  providers: [TasksService],
  controllers: [TasksController],
  exports: [TasksService],
})
export class TasksModule {}
