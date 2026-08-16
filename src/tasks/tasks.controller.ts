import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { MoveTaskDto } from './dto/move-task.dto';
import { QueryTasksDto } from './dto/query-tasks.dto';
import { ReorderDto } from './dto/reorder.dto';
import { FirebaseAuthGuard } from '../common/guards/firebase-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('tasks')
@ApiBearerAuth()
@Controller('tasks')
@UseGuards(FirebaseAuthGuard)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}


  // creer une taches
  /** Crée une tâche */
  @Post()
  create(
    @Body() dto: CreateTaskDto,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.tasksService.create(dto, currentUser.uid);
  }


  /** Liste les tâches d'un tableau (filtres, tri, pagination via QueryTasksDto) */
  @Get('board/:boardId')
  findAllByBoard(
    @Param('boardId') boardId: string,
    @Query() query: QueryTasksDto,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.tasksService.findAllByBoard(boardId, currentUser.uid, query);
  }

  /** Liste les tâches d'une colonne */
  @Get('column/:columnId')
  findAllByColumn(
    @Param('columnId') columnId: string,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.tasksService.findAllByColumn(columnId, currentUser.uid);
  }

  /** Liste les tâches assignées à l'utilisateur connecté (tous boards confondus) */
  @Get('mine')
  findMyTasks(@CurrentUser() currentUser: DecodedIdToken) {
    return this.tasksService.findMyTasks(currentUser.uid);
  }


  /** Détail d'une tâche */
  @Get(':id')
  findOne(
    @Param('id') id: string,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.tasksService.findOne(id, currentUser.uid);
  }


  /** Met à jour une tâche */
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateTaskDto,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.tasksService.update(id, dto, currentUser.uid);
  }

  /** Déplace une tâche vers une autre colonne (drag & drop) */
  @Patch(':id/move')
  move(
    @Param('id') id: string,
    @Body() dto: MoveTaskDto,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.tasksService.move(id, dto, currentUser.uid);
  }

  /** Réordonne les tâches d'une colonne */
  @Patch('column/:columnId/reorder')
  reorder(
    @Param('columnId') columnId: string,
    @Body() dto: ReorderDto,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.tasksService.reorder(columnId, dto.taskOrders, currentUser.uid);
  }

  /** Met à jour la checklist d'une tâche */
  @Patch(':id/checklist')
  updateChecklist(
    @Param('id') id: string,
    @Body() checklist: { text: string; done: boolean }[],
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.tasksService.updateChecklist(id, checklist, currentUser.uid);
  }

  /** Assigne une personne à une tâche (envoie une notification FCM) */
  @Post(':id/assignees/:assigneeId')
  addAssignee(
    @Param('id') id: string,
    @Param('assigneeId') assigneeId: string,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.tasksService.addAssignee(id, assigneeId, currentUser.uid);
  }

  /** Retire une personne d'une tâche */
  @Delete(':id/assignees/:assigneeId')
  removeAssignee(
    @Param('id') id: string,
    @Param('assigneeId') assigneeId: string,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.tasksService.removeAssignee(id, assigneeId, currentUser.uid);
  }

  /** Incrémente le compteur de vues de la tâche */
  @Post(':id/view')
  async registerView(
    @Param('id') id: string,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    await this.tasksService.findOne(id, currentUser.uid);
    await this.tasksService.incrementViewsCount(id);
    return { success: true };
  }

  /** Supprime une tâche */
  @Delete(':id')
  remove(
    @Param('id') id: string,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.tasksService.delete(id, currentUser.uid);
  }
}
