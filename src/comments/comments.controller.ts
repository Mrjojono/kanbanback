import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { CommentsService } from './comments.service';
import { CreateCommentDto } from './dto/create-comment.dto';
import { UpdateCommentDto } from './dto/update-comment.dto';
import { FirebaseAuthGuard } from '../common/guards/firebase-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('comments')
@ApiBearerAuth()
@Controller()
@UseGuards(FirebaseAuthGuard)
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  /** Ajoute un commentaire à une tâche */
  @Post('tasks/:taskId/comments')
  create(
    @Param('taskId') taskId: string,
    @Body() dto: CreateCommentDto,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.commentsService.create(taskId, dto, currentUser.uid);
  }

  /** Liste les commentaires d'une tâche (du plus ancien au plus récent) */
  @Get('tasks/:taskId/comments')
  findAllByTask(
    @Param('taskId') taskId: string,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.commentsService.findAllByTask(taskId, currentUser.uid);
  }

  /** Supprime un commentaire (auteur ou admin du tableau) */
  @Delete('comments/:commentId')
  remove(
    @Param('commentId') commentId: string,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.commentsService.delete(commentId, currentUser.uid);
  }

  /** Modifie un commentaire (auteur uniquement) */
  @Patch('comments/:commentId')
  update(
    @Param('commentId') commentId: string,
    @Body() dto: UpdateCommentDto,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.commentsService.update(commentId, dto.text, currentUser.uid);
  }
}
