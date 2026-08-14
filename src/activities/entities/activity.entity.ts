import { Timestamp } from 'firebase-admin/firestore';

export interface Activity {
  /** Identifiant unique de l'entrée du journal */
  id: string;
  /** Identifiant du tableau */
  boardId: string;
  /** Uid de l'utilisateur à l'origine de l'action */
  actorId: string;
  /** Nom d'affichage de l'acteur */
  actorName: string;
  /** Type d'action (ex : task.created, member.added...) */
  action: string;
  /** Type d'entité concernée (board, task, column, label, member...) */
  entityType: string;
  /** Identifiant de l'entité concernée */
  entityId: string;
  /** Détails supplémentaires de l'action */
  details: Record<string, any> | null;
  /** Date de l'action */
  createdAt: Timestamp;
}
