import {Timestamp} from "firebase-admin/firestore";

export interface User {
  /** Uid Firebase de l'utilisateur */
  uid: string;
  /** Adresse email */
  email: string;
  /** Nom d'affichage */
  displayName: string;
  /** URL de la photo de profil (ou null) */
  photoURL: string | null;
  /** Rôle dans l'application */
  role: 'admin'| 'member' | 'viewer';
  /** Tokens FCM des appareils (notifications push) */
  fcmTokens: string[];
  /** Date de création du profil */
  createdAt: Timestamp;
}
