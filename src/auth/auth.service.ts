import { Injectable, BadRequestException, UnauthorizedException } from '@nestjs/common';
import {  type DecodedIdToken } from 'firebase-admin/auth';
import { UsersService } from '../users/users.service';
import { EmailService } from '../email/email.service';
import { firestore } from '../config/firebase.config';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

// Authentification email/mot de passe gérée via l'API REST de Firebase Identity Toolkit.
// Le backend ne stocke jamais les mots de passe : Firebase s'en charge et renvoie
// un idToken qui est ensuite validé par le FirebaseAuthGuard (même mécanisme qu'avant).
const IDENTITY_TOOLKIT = 'https://identitytoolkit.googleapis.com/v1';

function apiKey(): string {
  const key = process.env.FIREBASE_WEB_API_KEY;
  if (!key) {
    throw new BadRequestException(
      'FIREBASE_WEB_API_KEY is not configured (à ajouter dans le .env)',
    );
  }
  return key;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly emailService: EmailService,
  ) {}

  // inscription : crée le compte Firebase puis le profil dans Firestore
  async register(dto: RegisterDto) {
    const res = await fetch(
      `${IDENTITY_TOOLKIT}/accounts:signUp?key=${apiKey()}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: dto.email,
          password: dto.password,
          displayName: dto.displayName ?? '',
          returnSecureToken: true,
        }),
      },
    );
    const data = await res.json();
    if (!res.ok) {
      throw new BadRequestException(data.error?.message ?? 'Registration failed');
    }

    const user = await this.usersService.findOrCreate({
      uid: data.localId,
      email: data.email ?? dto.email,
      name: dto.displayName ?? '',
      picture: null,
    });

    await this.emailService.sendWelcome(
      user.email,
      user.displayName || user.email.split('@')[0],
    );

    return {
      accessToken: data.idToken,
      refreshToken: data.refreshToken,
      expiresIn: data.expiresIn,
      user,
    };
  }

  // connexion : vérifie les identifiants chez Firebase puis renvoie un idToken
  async login(dto: LoginDto) {
    const res = await fetch(
      `${IDENTITY_TOOLKIT}/accounts:signInWithPassword?key=${apiKey()}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: dto.email,
          password: dto.password,
          returnSecureToken: true,
        }),
      },
    );
    const data = await res.json();
    if (!res.ok) {
      throw new UnauthorizedException(data.error?.message ?? 'Invalid credentials');
    }

    const user = await this.usersService.findOrCreate({
      uid: data.localId,
      email: data.email ?? dto.email,
      name: data.displayName ?? '',
      picture: data.photoUrl ?? null,
    });

    return {
      accessToken: data.idToken,
      refreshToken: data.refreshToken,
      expiresIn: data.expiresIn,
      user,
    };
  }

  async syncUser(decodedToken: DecodedIdToken) {
    return this.usersService.findOrCreate(decodedToken);
  }


  //recuperation du profil d'une utilisateur
  async getUserProfile(uid: string) {
    const doc = await firestore.collection('users').doc(uid).get();
    return doc.exists ? doc.data() : null;
  }

}
