import { Timestamp } from 'firebase-admin/firestore';

export interface Board {
  /** Identifiant unique du tableau */
  id: string;
  /** Nom du tableau */
  name: string;
  /** Description du tableau */
  description: string;
  /** Uid du propriétaire (admin) */
  ownerId: string;
  /** Uids des membres du tableau */
  memberIds: string[];
  /** Rôle de chaque membre (admin | member | viewer) */
  memberRoles: Record<string, 'admin' | 'member' | 'viewer'>;
  /** Date de création */
  createdAt: Timestamp;
  /** Date de dernière modification */
  updatedAt: Timestamp;
}
