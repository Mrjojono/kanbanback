// Journal d'activite écrit avec l'aide d'une IA
import { Injectable } from '@nestjs/common';
import { Timestamp } from 'firebase-admin/firestore';
import { firestore } from '../config/firebase.config';
import { Activity } from './entities/activity.entity';
import { RealtimeService } from '../realtime/realtime.service';

@Injectable()
export class ActivitiesService {
  private readonly collection = firestore.collection('activities');

  constructor(private readonly realtimeService: RealtimeService) {}

  // journalise une action sur un board et previent les clients connectes en direct
  async log(
    boardId: string,
    actorId: string,
    action: string,
    entityType: string,
    entityId: string,
    details?: Record<string, any>,
  ): Promise<Activity> {
    const userDoc = await firestore.collection('users').doc(actorId).get();
    const actorName = (userDoc.data()?.displayName as string) ?? actorId;

    const docRef = this.collection.doc();
    const activity: Activity & { createdAt: Timestamp } = {
      id: docRef.id,
      boardId,
      actorId,
      actorName,
      action,
      entityType,
      entityId,
      details: details ?? null,
      createdAt: Timestamp.now(),
    };

    await docRef.set(activity);
    this.realtimeService.emitToBoard(boardId, 'activity:created', activity);
    return activity;
  }

  // historique d'un board, de la plus recente a la plus ancienne
  // (tri en memoire pour eviter un index compose Firestore)
  async findAllByBoard(boardId: string): Promise<Activity[]> {
    const snapshot = await this.collection.where('boardId', '==', boardId).get();

    return snapshot.docs
      .map((doc) => ({ id: doc.id, ...doc.data() } as Activity))
      .sort((a, b) => {
        const diff = b.createdAt.seconds - a.createdAt.seconds;
        return diff !== 0 ? diff : b.createdAt.nanoseconds - a.createdAt.nanoseconds;
      });
  }
}
