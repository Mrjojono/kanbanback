import { Injectable, NotFoundException } from '@nestjs/common';
import { type DecodedIdToken } from 'firebase-admin/auth';
import { FieldValue } from 'firebase-admin/firestore';
import { firestore } from '../config/firebase.config';
import { User } from './entities/user.entity';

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

  // Mettre à jour certains champs (displayName, photoURL...)
  async update(uid: string, data: Partial<User>): Promise<User> {
    await this.collection.doc(uid).update(data);
    return this.findOne(uid);
  }

  // Changer le rôle (réservé à un admin, via RolesGuard sur le controller)
  async updateRole(uid: string, role: User['role']): Promise<User> {
    await this.collection.doc(uid).update({ role });
    return this.findOne(uid);
  }

  // Ajouter un token FCM (notifications push, un appareil à la fois)
  async addFcmToken(uid: string, token: string): Promise<void> {
    await this.collection.doc(uid).update({
      fcmTokens: FieldValue.arrayUnion(token),
    });
  }
}
