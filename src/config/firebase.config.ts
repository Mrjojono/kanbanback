import { join } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

function getServiceAccount(): Record<string, string> {
  // Option 1: variable d'env en base64 (Render free)
  if (process.env.FIREBASE_SA_BASE64) {
    return JSON.parse(Buffer.from(process.env.FIREBASE_SA_BASE64, 'base64').toString());
  }

  // Option 2: fichier local
  const candidates = [
    join(process.cwd(), 'credentials', 'firebase-service-account.json'),
    join(process.cwd(), 'firebase-service-account.json'),
  ];
  for (const p of candidates) {
    if (existsSync(p)) return JSON.parse(readFileSync(p, 'utf8'));
  }

  throw new Error('Firebase service account not found (set FIREBASE_SA_BASE64 or place the file)');
}

if (getApps().length === 0) {
  initializeApp({
    credential: cert(getServiceAccount() as any),
  });
}

export const firebaseAuth = getAuth();
export const firestore = getFirestore();
