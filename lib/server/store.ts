import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from './firebaseAdmin';

export const KINDS = ['filaments', 'products', 'orders'] as const;
export type Kind = (typeof KINDS)[number];

export type UserDoc = { uid: string; filaments: string[]; products?: string[]; orders?: string[] };

const userRef = (uid: string) => adminDb().collection('users').doc(uid);

export async function ensureUser(uid: string): Promise<UserDoc> {
  const ref = userRef(uid);
  const snap = await ref.get();
  if (snap.exists) {
    return snap.data() as UserDoc;
  }
  const fresh: UserDoc = { uid, filaments: [] };
  await ref.set(fresh);
  return fresh;
}

export async function readUser(uid: string): Promise<UserDoc | null> {
  const snap = await userRef(uid).get();
  return snap.exists ? (snap.data() as UserDoc) : null;
}

async function ownedIds(uid: string, kind: Kind): Promise<Set<string>> {
  const user = await readUser(uid);
  return new Set(((user?.[kind] as string[] | undefined) || []).filter((x) => typeof x === 'string'));
}

export class ForbiddenError extends Error {}

/** Only fields the client may set: never the id or the owner. */
function clean(data: Record<string, unknown>): Record<string, unknown> {
  const { id: _id, ownerUid: _owner, ...rest } = data || {};
  return rest;
}

export async function create(uid: string, kind: Kind, data: Record<string, unknown>): Promise<string> {
  const ref = adminDb().collection(kind).doc();
  await ref.set({ hidden: false, ...clean(data), id: ref.id, ownerUid: uid });
  await userRef(uid).set({ uid, [kind]: FieldValue.arrayUnion(ref.id) }, { merge: true });
  return ref.id;
}

/** Adds an existing doc to the user's list, if it is theirs. */
export async function append(uid: string, kind: Kind, id: string): Promise<void> {
  const snap = await adminDb().collection(kind).doc(id).get();
  if (!snap.exists || snap.get('ownerUid') !== uid) {
    throw new ForbiddenError(`Not your ${kind.slice(0, -1)}`);
  }
  await userRef(uid).set({ uid, [kind]: FieldValue.arrayUnion(id) }, { merge: true });
}

export async function list(uid: string, kind: Kind, ids: string[]): Promise<unknown[]> {
  const owned = await ownedIds(uid, kind);
  const wanted = (ids || []).filter((id) => owned.has(id));
  if (!wanted.length) {
    return [];
  }
  const col = adminDb().collection(kind);
  const snaps = await adminDb().getAll(...wanted.map((id) => col.doc(id)));
  return snaps.filter((s) => s.exists).map((s) => s.data());
}

export async function update(uid: string, kind: Kind, id: string, updates: Record<string, unknown>): Promise<void> {
  const owned = await ownedIds(uid, kind);
  if (!owned.has(id)) {
    throw new ForbiddenError(`Not your ${kind.slice(0, -1)}`);
  }
  const changes = clean(updates);
  if (Object.keys(changes).length) {
    await adminDb().collection(kind).doc(id).update(changes);
  }
}
