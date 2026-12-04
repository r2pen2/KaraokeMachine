import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

/** The Firebase project isn't set up on this server (no service account). */
export class NotConfiguredError extends Error {
  constructor() {
    super(
      'The database is not connected: set the FIREBASE_SERVICE_ACCOUNT secret on r2pen2/KaraokeMachine and redeploy.'
    );
  }
}

function serviceAccountJson(): string | null {
  const b64 = process.env.FIREBASE_SERVICE_ACCOUNT_B64;
  if (b64) {
    return Buffer.from(b64, 'base64').toString('utf8');
  }
  return process.env.FIREBASE_SERVICE_ACCOUNT || null;
}

export function isConfigured(): boolean {
  return Boolean(serviceAccountJson());
}

let app: App | undefined;

export function adminApp(): App {
  if (app) {
    return app;
  }
  if (getApps().length) {
    app = getApps()[0]!;
    return app;
  }
  const raw = serviceAccountJson();
  if (!raw) {
    throw new NotConfiguredError();
  }
  const account = JSON.parse(raw);
  app = initializeApp({ credential: cert(account), projectId: account.project_id });
  return app;
}

export const adminDb = () => getFirestore(adminApp());
export const adminAuth = () => getAuth(adminApp());
