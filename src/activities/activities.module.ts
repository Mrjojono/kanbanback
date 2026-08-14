import { Module, Global } from '@nestjs/common';
import { ActivitiesService } from './activities.service';
import { ActivitiesController } from './activities.controller';
import { BoardsModule } from '../boards/boards.module';

// module global : ActivitiesService est injectable dans les autres services sans re-import
// C'est pour eviter une dependance circulaire avec BoardsModule qui journalise ses propres actions
@Global()
@Module({
  imports: [BoardsModule],
  controllers: [ActivitiesController],
  providers: [ActivitiesService],
  exports: [ActivitiesService],
})
export class ActivitiesModule {}
