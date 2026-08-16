import { Injectable, NotFoundException } from '@nestjs/common';
import { FieldValue } from 'firebase-admin/firestore';
import { firestore } from '../config/firebase.config';
import { Column } from './entities/column.entity';
import { CreateColumnDto } from './dto/create-column.dto';
import { UpdateColumnDto } from './dto/update-column.dto';
import { BoardsService } from '../boards/boards.service';

import { RealtimeService } from '../realtime/realtime.service';

import { ActivitiesService } from '../activities/activities.service';

@Injectable()
export class ColumnsService {
  private readonly collection = firestore.collection('columns');

  constructor(
    private readonly boardsService: BoardsService,
    private readonly realtimeService: RealtimeService,
    private readonly activitiesService: ActivitiesService,
  ) {}

  async create(boardId: string, dto: CreateColumnDto, userId: string): Promise<Column> {
    await this.boardsService.assertMember(boardId, userId, ['admin', 'member']);

    const lastColumn = await this.collection
      .where('boardId', '==', boardId)
      .orderBy('order', 'desc')
      .limit(1)
      .get();

    const nextOrder = lastColumn.empty ? 0 : (lastColumn.docs[0].data() as Column).order + 1;

    const docRef = this.collection.doc();
    const column: Column & { createdAt: any } = {
      id: docRef.id,
      boardId,
      name: dto.name,
      order: dto.order ?? nextOrder,
      color: dto.color ?? '#6366f1',
      createdAt: FieldValue.serverTimestamp(),
    };

    await docRef.set(column);
    this.realtimeService.emitToBoard(boardId, 'column:created', column);
    await this.activitiesService.log(boardId, userId, 'column.created', 'column', column.id, { name: dto.name });
    return column;
  }

  async findAll(boardId: string, userId: string): Promise<Column[]> {
    await this.boardsService.assertMember(boardId, userId);

    const snapshot = await this.collection
      .where('boardId', '==', boardId)
      .orderBy('order')
      .get();

    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Column));
  }

  async findOne(columnId: string, userId: string): Promise<Column> {
    const doc = await this.collection.doc(columnId).get();
    if (!doc.exists) {
      throw new NotFoundException(`Column ${columnId} not found`);
    }
    const column = { id: doc.id, ...doc.data() } as Column;
    await this.boardsService.assertMember(column.boardId, userId);
    return column;
  }

  async update(columnId: string, dto: UpdateColumnDto, userId: string): Promise<Column> {
    const column = await this.findOne(columnId, userId);
    await this.boardsService.assertMember(column.boardId, userId, ['admin', 'member']);

    await this.collection.doc(columnId).update(dto);
    const updated = await this.findOne(columnId, userId);
    this.realtimeService.emitToBoard(updated.boardId, 'column:updated', updated);
    await this.activitiesService.log(updated.boardId, userId, 'column.updated', 'column', columnId, { ...dto });
    return updated;
  }

  async delete(columnId: string, userId: string): Promise<void> {
    const column = await this.findOne(columnId, userId);
    await this.boardsService.assertMember(column.boardId, userId, ['admin']);

    const tasks = await firestore
      .collection('tasks')
      .where('columnId', '==', columnId)
      .get();

    const batch = firestore.batch();
    for (const doc of tasks.docs) {
      batch.delete(doc.ref);
    }
    batch.delete(this.collection.doc(columnId));
    await batch.commit();

    this.realtimeService.emitToBoard(column.boardId, 'column:deleted', { id: columnId });
    await this.activitiesService.log(column.boardId, userId, 'column.deleted', 'column', columnId, { name: column.name });
  }

  async reorder(boardId: string, columnOrders: { id: string; order: number }[], userId: string): Promise<void> {
    await this.boardsService.assertMember(boardId, userId, ['admin', 'member']);

    const batch = firestore.batch();
    for (const { id, order } of columnOrders) {
      const ref = this.collection.doc(id);
      batch.update(ref, { order });
    }
    await batch.commit();
    this.realtimeService.emitToBoard(boardId, 'column:reordered', { boardId, columnOrders });
    await this.activitiesService.log(boardId, userId, 'column.reordered', 'column', boardId, {
      count: columnOrders.length,
    });
  }
}
