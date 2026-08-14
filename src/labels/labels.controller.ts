// Controleur labels écrit avec l'aide d'une IA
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
import { LabelsService } from './labels.service';
import { CreateLabelDto } from './dto/create-label.dto';
import { UpdateLabelDto } from './dto/update-label.dto';
import { FirebaseAuthGuard } from '../common/guards/firebase-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('labels')
@ApiBearerAuth()
@Controller()
@UseGuards(FirebaseAuthGuard)
export class LabelsController {
  constructor(private readonly labelsService: LabelsService) {}

  /** Crée un label (étiquette colorée) dans un tableau */
  @Post('boards/:boardId/labels')
  create(
    @Param('boardId') boardId: string,
    @Body() dto: CreateLabelDto,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.labelsService.create(boardId, dto, currentUser.uid);
  }

  /** Liste les labels d'un tableau, triés par nom */
  @Get('boards/:boardId/labels')
  findAll(
    @Param('boardId') boardId: string,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.labelsService.findAll(boardId, currentUser.uid);
  }

  /** Modifie un label */
  @Patch('labels/:labelId')
  update(
    @Param('labelId') labelId: string,
    @Body() dto: UpdateLabelDto,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.labelsService.update(labelId, dto, currentUser.uid);
  }

  /** Supprime un label */
  @Delete('labels/:labelId')
  remove(
    @Param('labelId') labelId: string,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    return this.labelsService.delete(labelId, currentUser.uid);
  }
}
