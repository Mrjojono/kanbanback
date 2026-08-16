import { Module } from '@nestjs/common';
import { ConfigModule } from "@nestjs/config";
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { TasksModule } from './tasks/tasks.module';
import { BoardsModule } from './boards/boards.module';
import { ColumnsModule } from './columns/columns.module';
import { RealtimeModule } from './realtime/realtime.module';
import { CommentsModule } from './comments/comments.module';
import { LabelsModule } from './labels/labels.module';
import { ActivitiesModule } from './activities/activities.module';
import { NotificationsModule } from './notifications/notifications.module';
import { EmailModule } from './email/email.module';

@Module({
  imports: [
    ThrottlerModule.forRoot([{ ttl: 60, limit: 30 }]),
    ConfigModule.forRoot({ cache: true, isGlobal: true }),
    AuthModule,
    UsersModule,
    TasksModule,
    BoardsModule,
    ColumnsModule,
    RealtimeModule,
    CommentsModule,
    LabelsModule,
    ActivitiesModule,
    NotificationsModule,
    EmailModule,
  ],
})
export class AppModule {}
