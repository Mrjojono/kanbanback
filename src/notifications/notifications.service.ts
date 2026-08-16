import { Injectable } from '@nestjs/common';
import { FieldValue } from 'firebase-admin/firestore';
import { firestore } from '../config/firebase.config';
import { getMessaging } from 'firebase-admin/messaging';
import { AppNotification } from './entities/notification.entity';

@Injectable()
export class NotificationsService {
  private readonly collection = firestore.collection('notifications');

  // écrit une notification dans l'inbox de l'utilisateur puis tente l'envoi FCM
  async notifyUser(
    uid: string,
    title: string,
    body: string,
    data?: Record<string, string>,
  ) {
    await this.writeInbox(uid, title, body, data);

    const userDoc = await firestore.collection('users').doc(uid).get();
    const tokens: string[] = userDoc.data()?.fcmTokens ?? [];

    if (tokens.length === 0) {
      return;
    }

    try {
      await getMessaging().sendEachForMulticast({
        tokens,
        notification: { title, body },
        data,
      });
    } catch (err) {
      // on ne fait pas echouer l'operation principale si la notification n'aboutit pas
      console.error('FCM send failed:', err);
    }
  }

  // liste les notifications non lues en premier, les plus recentes en haut
  async findAll(uid: string): Promise<AppNotification[]> {
    const snapshot = await this.collection
      .where('uid', '==', uid)
      .orderBy('createdAt', 'desc')
      .limit(50)
      .get();
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as AppNotification);
  }

  // marque toutes les notifications de l'utilisateur comme lues
  async markAllAsRead(uid: string): Promise<{ updated: number }> {
    const snapshot = await this.collection
      .where('uid', '==', uid)
      .where('read', '==', false)
      .get();
    const batch = firestore.batch();
    snapshot.docs.forEach((doc) => batch.update(doc.ref, { read: true }));
    await batch.commit();
    return { updated: snapshot.size };
  }

  // marque une notification comme lue (seul le destinataire peut la modifier)
  async markAsRead(id: string, uid: string): Promise<AppNotification> {
    const doc = this.collection.doc(id);
    const snapshot = await doc.get();
    if (!snapshot.exists) {
      const notFound = new Error('Notification not found');
      (notFound as Error & { status?: number }).status = 404;
      throw notFound;
    }
    const current = snapshot.data() as AppNotification;
    if (current.uid !== uid) {
      const forbidden = new Error('You can only update your own notifications');
      (forbidden as Error & { status?: number }).status = 403;
      throw forbidden;
    }
    await doc.update({ read: true });
    const updated = await doc.get();
    return { id: doc.id, ...updated.data() } as AppNotification;
  }

  private async writeInbox(uid: string, title: string, body: string, data?: Record<string, string>) {
    await this.collection.add({
      uid,
      title,
      body,
      data: data ?? null,
      read: false,
      createdAt: FieldValue.serverTimestamp(),
    });
  }
}
