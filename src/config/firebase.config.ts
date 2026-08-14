import { join } from 'node:path';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const serviceAccountPath = join(
  process.cwd(),
  'credentials',
  'firebase-service-account.json',
);


  if (getApps().length === 0) {
    initializeApp({
      credential: cert(serviceAccountPath),
    });
  }

export const firebaseAuth = getAuth();
export const firestore = getFirestore();
