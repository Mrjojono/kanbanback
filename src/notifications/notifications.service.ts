import { Injectable } from '@nestjs/common';
import { firestore } from '../config/firebase.config';
import { getMessaging } from 'firebase-admin/messaging';

@Injectable()
export class NotificationsService {

  // envoie une notification a tous les appareils enregistres d'un utilisateur
  async notifyUser(uid: string, title: string, body: string, data?: Record<string, string>) {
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
}
