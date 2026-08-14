import { Timestamp } from 'firebase-admin/firestore';

export interface Label {
  /** Identifiant unique du label */
  id: string;
  /** Identifiant du tableau */
  boardId: string;
  /** Nom du label */
  name: string;
  /** Couleur du label (hex) */
  color: string;
  /** Date de création */
  createdAt: Timestamp;
}
