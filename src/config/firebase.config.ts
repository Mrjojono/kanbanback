import { join } from 'node:path';
import { existsSync } from 'node:fs';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const serviceAccountPath = existsSync(join(process.cwd(), 'credentials', 'firebase-service-account.json'))
  ? join(process.cwd(), 'credentials', 'firebase-service-account.json')
  : join(process.cwd(), 'firebase-service-account.json');


  if (getApps().length === 0) {
    initializeApp({
      credential: cert(serviceAccountPath),
    });
  }

export const firebaseAuth = getAuth();
export const firestore = getFirestore();
