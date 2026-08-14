import { Timestamp } from 'firebase-admin/firestore';

export interface Comment {
  /** Identifiant unique du commentaire */
  id: string;
  /** Identifiant de la tâche */
  taskId: string;
  /** Identifiant du tableau */
  boardId: string;
  /** Uid de l'auteur */
  authorId: string;
  /** Nom d'affichage de l'auteur */
  authorName: string;
  /** Photo de l'auteur (ou null) */
  authorPhoto: string | null;
  /** Contenu du commentaire */
  text: string;
  /** Date de création */
  createdAt: Timestamp;
}
