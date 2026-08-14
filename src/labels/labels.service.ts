import { Injectable, NotFoundException } from '@nestjs/common';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { firestore } from '../config/firebase.config';
import { Label } from './entities/label.entity';
import { CreateLabelDto } from './dto/create-label.dto';
import { UpdateLabelDto } from './dto/update-label.dto';
import { BoardsService } from '../boards/boards.service';
import { RealtimeService } from '../realtime/realtime.service';
// journalisation ajoutee avec l'aide d'une IA (commentaires d'attribution exigés par le sujet)
import { ActivitiesService } from '../activities/activities.service';

@Injectable()
export class LabelsService {
  private readonly collection = firestore.collection('labels');

  constructor(
    private readonly boardsService: BoardsService,
    private readonly realtimeService: RealtimeService,
    private readonly activitiesService: ActivitiesService,
  ) {}

  // cree un label dans un board (palette de couleurs/etiquettes)
  async create(boardId: string, dto: CreateLabelDto, userId: string): Promise<Label> {
    await this.boardsService.assertMember(boardId, userId, ['admin', 'member']);

    const docRef = this.collection.doc();
    const label: Label & { createdAt: Timestamp } = {
      id: docRef.id,
      boardId,
      name: dto.name,
      color: dto.color ?? '#64748b',
      createdAt: Timestamp.now(),
    };

    await docRef.set(label);
    this.realtimeService.emitToBoard(boardId, 'label:created', label);
    await this.activitiesService.log(boardId, userId, 'label.created', 'label', label.id, { name: dto.name });
    return label;
  }

  // liste les labels d'un board, tries par nom
  async findAll(boardId: string, userId: string): Promise<Label[]> {
    await this.boardsService.assertMember(boardId, userId);

    const snapshot = await this.collection.where('boardId', '==', boardId).get();

    return snapshot.docs
      .map((doc) => ({ id: doc.id, ...doc.data() } as Label))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  async findOne(labelId: string, userId: string): Promise<Label> {
    const doc = await this.collection.doc(labelId).get();
    if (!doc.exists) {
      throw new NotFoundException(`Label ${labelId} not found`);
    }
    const label = { id: doc.id, ...doc.data() } as Label;
    await this.boardsService.assertMember(label.boardId, userId);
    return label;
  }

  async update(labelId: string, dto: UpdateLabelDto, userId: string): Promise<Label> {
    const label = await this.findOne(labelId, userId);
    await this.boardsService.assertMember(label.boardId, userId, ['admin', 'member']);

    await this.collection.doc(labelId).update({
      ...dto,
      updatedAt: FieldValue.serverTimestamp(),
    });

    const updated = await this.findOne(labelId, userId);
    this.realtimeService.emitToBoard(updated.boardId, 'label:updated', updated);
    await this.activitiesService.log(updated.boardId, userId, 'label.updated', 'label', labelId, { ...dto });
    return updated;
  }

  async delete(labelId: string, userId: string): Promise<void> {
    const label = await this.findOne(labelId, userId);
    await this.boardsService.assertMember(label.boardId, userId, ['admin']);

    await this.collection.doc(labelId).delete();
    this.realtimeService.emitToBoard(label.boardId, 'label:deleted', { id: labelId });
    await this.activitiesService.log(label.boardId, userId, 'label.deleted', 'label', labelId, { name: label.name });
  }
}
