import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ActivitiesService } from './activities.service';
import { BoardsService } from '../boards/boards.service';
import { FirebaseAuthGuard } from '../common/guards/firebase-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { DecodedIdToken } from 'firebase-admin/auth';

@ApiTags('activities')
@ApiBearerAuth()
@Controller()
@UseGuards(FirebaseAuthGuard)
export class ActivitiesController {
  constructor(
    private readonly activitiesService: ActivitiesService,
    private readonly boardsService: BoardsService,
  ) {}

  /** Historique du journal d'activité d'un tableau (réservé aux membres) */
  @Get('boards/:boardId/activities')
  async findAllByBoard(
    @Param('boardId') boardId: string,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    await this.boardsService.assertMember(boardId, currentUser.uid);
    return this.activitiesService.findAllByBoard(boardId);
  }
}
