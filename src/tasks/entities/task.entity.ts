import { Timestamp } from 'firebase-admin/firestore';

export interface ChecklistItem {
  /** Contenu de l'élément */
  text: string;
  /** Élément coché ? */
  done: boolean;
}

export interface TaskLabel {
  /** Nom du label */
  name: string;
  /** Couleur du label (hex) */
  color: string;
}

export interface Task {
  /** Identifiant unique de la tâche */
  id: string;
  /** Titre de la tâche */
  title: string;
  /** Description de la tâche */
  description: string;
  /** Identifiant du tableau parent */
  boardId: string;
  /** Identifiant de la colonne courante */
  columnId: string;
  /** Position dans la colonne */
  order: number;
  /** Label appliqué (ou null) */
  label: TaskLabel | null;
  /** Uids des personnes assignées */
  assigneeIds: string[];
  /** Échéance (ou null) */
  dueDate: Timestamp | null;
  /** Priorité */
  priority: 'low' | 'medium' | 'high';
  /** Liste de contrôle */
  checklist: ChecklistItem[];
  /** Nombre de pièces jointes */
  attachmentsCount: number;
  /** Nombre de commentaires */
  commentsCount: number;
  /** Nombre de vues */
  viewsCount: number;
  /** Uid du créateur */
  createdBy: string;
  /** Date de création */
  createdAt: Timestamp;
  /** Date de dernière modification */
  updatedAt: Timestamp;
}

/** Résultat paginé renvoyé par la liste des tâches d'un board */
export interface TaskPage {
  /** Tâches de la page */
  items: Task[];
  /** Nombre total de tâches */
  total: number;
  /** Numéro de page */
  page: number;
  /** Limite par page */
  limit: number;
  /** Y a-t-il une page suivante ? */
  hasMore: boolean;
}
