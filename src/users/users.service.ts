import { Injectable, NotFoundException } from '@nestjs/common';
import { type DecodedIdToken } from 'firebase-admin/auth';
import { FieldValue } from 'firebase-admin/firestore';
import { firestore } from '../config/firebase.config';
import { User } from './entities/user.entity';
import { EmailService } from '../email/email.service';
import { NotificationsService } from '../notifications/notifications.service';

// champs Firebase réellement utilisés pour créer/synchroniser le profil
export type FirebaseIdentity = {
  uid: string;
  email?: string;
  name?: string;
  picture?: string | null;
};

@Injectable()
export class UsersService {
  private readonly collection = firestore.collection('users');

  constructor(
    private readonly emailService: EmailService,
    private readonly notificationsService: NotificationsService,
  ) {}

  // Utilisé par AuthService au premier login (crée le profil s'il n'existe pas)
  async findOrCreate(identity: FirebaseIdentity): Promise<User> {
    const ref = this.collection.doc(identity.uid);
    const doc = await ref.get();

    if (!doc.exists) {
      const newUser: Omit<User, 'createdAt'> & { createdAt: any } = {
        uid: identity.uid,
        email: identity.email ?? '',
        displayName: identity.name ?? '',
        photoURL: identity.picture ?? null,
        role: 'member',
        fcmTokens: [],
        createdAt: FieldValue.serverTimestamp(),
      };
      await ref.set(newUser);
    }

    const result = await ref.get();
    return result.data() as User;
  }

  // Lire un profil par uid
  async findOne(uid: string): Promise<User> {
    const doc = await this.collection.doc(uid).get();
    if (!doc.exists) {
      throw new NotFoundException(`User ${uid} not found`);
    }
    return doc.data() as User;
  }

  // Recherche d'utilisateurs par email (préfixe), pour l'invitation sur un board
  async searchByEmail(email: string, limit = 10): Promise<User[]> {
    const needle = email.trim().toLowerCase();
    if (!needle) {
      return [];
    }
    const snapshot = await this.collection
      .where('email', '>=', needle)
      .where('email', '<=', needle + '\uf8ff')
      .limit(limit)
      .get();
    return snapshot.docs.map((doc) => doc.data() as User);
  }

  // Mettre à jour certains champs (displayName, photoURL...)
  async update(uid: string, data: Partial<User>): Promise<User> {
    const plain: Record<string, any> = {};
    if (data.displayName !== undefined) plain.displayName = data.displayName;
    if (data.photoURL !== undefined) plain.photoURL = data.photoURL;
    await this.collection.doc(uid).update(plain);
    return this.findOne(uid);
  }

  // Changer le rôle (réservé à un admin, via RolesGuard sur le controller)
  async updateRole(uid: string, role: User['role']): Promise<User> {
    await this.collection.doc(uid).update({ role });
    const user = await this.findOne(uid);

    await this.notificationsService.notifyUser(
      uid,
      'Votre rôle a changé',
      `Vous êtes maintenant ${role} sur la plateforme.`,
    );

    await this.emailService.sendRoleChanged(
      user.email,
      user.displayName || user.email.split('@')[0],
      role,
    );

    return user;
  }

  // Ajouter un token FCM (notifications push, un appareil à la fois)
  async addFcmToken(uid: string, token: string): Promise<void> {
    await this.collection.doc(uid).update({
      fcmTokens: FieldValue.arrayUnion(token),
    });
  }
}
