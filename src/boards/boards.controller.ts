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
import { BoardsService } from './boards.service';
import { CreateBoardDto } from './dto/create-board.dto';
import { UpdateBoardDto } from './dto/update-board.dto';
import { AddMemberDto } from './dto/add-member.dto';
import { FirebaseAuthGuard } from '../common/guards/firebase-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('boards')
@ApiBearerAuth()
@Controller('boards')
@UseGuards(FirebaseAuthGuard)
export class BoardsController {
  constructor(private readonly boardsService: BoardsService) {}

  /** Crée un nouveau tableau */
  @Post()
  create(
    @Body() dto: CreateBoardDto,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.boardsService.create(dto, currentUser.uid);
  }

  /** Liste tous les tableaux auxquels l'utilisateur connecté est membre */
  @Get()
  findAll(@CurrentUser() currentUser: DecodedIdToken) {
    return this.boardsService.findAllForUser(currentUser.uid);
  }

  /** Détail d'un tableau (réservé aux membres) */
  @Get(':id')
  findOne(
    @Param('id') id: string,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.boardsService.assertMember(id, currentUser.uid);
  }

  /** Met à jour un tableau (réservé aux admins) */
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateBoardDto,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.boardsService.update(id, dto, currentUser.uid);
  }

  /** Supprime un tableau (réservé aux admins) */
  @Delete(':id')
  remove(
    @Param('id') id: string,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.boardsService.delete(id, currentUser.uid);
  }

  /** Ajoute un membre au tableau (réservé aux admins) */
  @Post(':id/members')
  addMember(
    @Param('id') id: string,
    @Body() dto: AddMemberDto,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.boardsService.addMember(id, dto.userId, dto.role, currentUser.uid);
  }

  /** Retire un membre du tableau (réservé aux admins) */
  @Delete(':id/members/:userId')
  removeMember(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.boardsService.removeMember(id, userId, currentUser.uid);
  }

  /** Change le rôle d'un membre (réservé aux admins) */
  @Patch(':id/members/:userId/role')
  updateMemberRole(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @Body('role') role: 'admin' | 'member' | 'viewer',
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.boardsService.updateMemberRole(id, userId, role, currentUser.uid);
  }

  /** Transfère la propriété du tableau à un autre admin (réservé au propriétaire) */
  @Post(':id/members/:userId/transfer')
  transferOwnership(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.boardsService.transferOwnership(id, userId, currentUser.uid);
  }
}
