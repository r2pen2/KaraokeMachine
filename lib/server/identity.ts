import { adminAuth } from './firebaseAdmin';

/**
 * Who is calling. In production the app sits behind joed.dev's sign-in (Traefik `sso@file`), which sets
 * X-Auth-Request-Email from the signed-in Google account and only lets in people Lumos gives "karaoke".
 * DEV_USER_EMAIL stands in for it under `next dev`.
 */
export function signedInEmail(req: Request): string | null {
  const header = req.headers.get('x-auth-request-email');
  if (header && header.includes('@')) {
    return header.trim().toLowerCase();
  }
  if (process.env.NODE_ENV !== 'production' && process.env.DEV_USER_EMAIL) {
    return process.env.DEV_USER_EMAIL.trim().toLowerCase();
  }
  return null;
}

const uids = new Map<string, string>();

/**
 * The data is keyed by Firebase Auth uid (from when the app signed in with Google through Firebase). Keep using
 * the uid Firebase has for this email so existing filaments, products and orders stay theirs; someone Firebase
 * never saw gets an id derived from their email.
 */
export async function uidForEmail(email: string): Promise<string> {
  const known = uids.get(email);
  if (known) {
    return known;
  }
  let uid: string;
  try {
    uid = (await adminAuth().getUserByEmail(email)).uid;
  } catch (err: any) {
    if (err?.code !== 'auth/user-not-found') {
      throw err;
    }
    uid = `joed:${email.replace(/\//g, '_')}`;
  }
  uids.set(email, uid);
  return uid;
}
