import { Timestamp } from 'firebase-admin/firestore';

export interface AppNotification {
  /** Id Firestore de la notification */
  id: string;
  /** Destinataire (uid Firebase) */
  uid: string;
  title: string;
  body: string;
  /** Contexte d'action (boardId, taskId...) */
  data?: Record<string, string>;
  read: boolean;
  createdAt: Timestamp;
}
