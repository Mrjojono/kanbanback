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
import { ColumnsService } from './columns.service';
import { CreateColumnDto } from './dto/create-column.dto';
import { UpdateColumnDto } from './dto/update-column.dto';
import { FirebaseAuthGuard } from '../common/guards/firebase-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('columns')
@ApiBearerAuth()
@Controller('boards/:boardId/columns')
@UseGuards(FirebaseAuthGuard)
export class ColumnsController {
  constructor(private readonly columnsService: ColumnsService) {}

  /** Crée une colonne dans un tableau (membre ou admin) */
  @Post()
  create(
    @Param('boardId') boardId: string,
    @Body() dto: CreateColumnDto,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.columnsService.create(boardId, dto, currentUser.uid);
  }

  /** Liste les colonnes d'un tableau, triées par ordre */
  @Get()
  findAll(
    @Param('boardId') boardId: string,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.columnsService.findAll(boardId, currentUser.uid);
  }

  /** Détail d'une colonne */
  @Get(':id')
  findOne(
    @Param('boardId') boardId: string,
    @Param('id') id: string,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.columnsService.findOne(id, currentUser.uid);
  }


  /** Réordonne les colonnes d'un tableau (admin) */
  @Patch('reorder')
  reorder(
    @Param('boardId') boardId: string,
    @Body() columnOrders: { id: string; order: number }[],
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.columnsService.reorder(boardId, columnOrders, currentUser.uid);
  }


  /** Renomme / met à jour une colonne */
  @Patch(':id')
  update(
    @Param('boardId') boardId: string,
    @Param('id') id: string,
    @Body() dto: UpdateColumnDto,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.columnsService.update(id, dto, currentUser.uid);
  }

  /** Supprime une colonne (admin) */
  @Delete(':id')
  remove(
    @Param('boardId') boardId: string,
    @Param('id') id: string,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.columnsService.delete(id, currentUser.uid);
  }


}
