import { NextResponse } from 'next/server';
import { NotConfiguredError } from '../../../lib/server/firebaseAdmin';
import { signedInEmail, uidForEmail } from '../../../lib/server/identity';
import { append, create, ensureUser, ForbiddenError, KINDS, list, readUser, update, type Kind } from '../../../lib/server/store';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const isKind = (k: unknown): k is Kind => typeof k === 'string' && (KINDS as readonly string[]).includes(k);

/** One endpoint for the app's data calls (lib/db/firestore.ts). The caller is the joed.dev signed-in user. */
export async function POST(req: Request) {
  const email = signedInEmail(req);
  if (!email) {
    return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  }
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  }
  const { op, kind, id, ids, data } = body || {};
  if (op !== 'me' && op !== 'readUser' && !isKind(kind)) {
    return NextResponse.json({ error: 'Unknown kind' }, { status: 400 });
  }
  try {
    const uid = await uidForEmail(email);
    let result: unknown;
    switch (op) {
      case 'me':
        await ensureUser(uid);
        result = { uid, email, displayName: req.headers.get('x-auth-request-preferred-username') || email };
        break;
      case 'readUser':
        result = await readUser(uid);
        break;
      case 'create':
        result = await create(uid, kind, data || {});
        break;
      case 'append':
        await append(uid, kind, String(id));
        break;
      case 'list':
        result = await list(uid, kind, Array.isArray(ids) ? ids.map(String) : []);
        break;
      case 'update':
        await update(uid, kind, String(id), data || {});
        break;
      default:
        return NextResponse.json({ error: 'Unknown op' }, { status: 400 });
    }
    return NextResponse.json({ result: result ?? null });
  } catch (err: any) {
    if (err instanceof NotConfiguredError) {
      return NextResponse.json({ error: err.message, notConfigured: true }, { status: 503 });
    }
    if (err instanceof ForbiddenError) {
      // 404, not 403: joed.dev's sign-in turns 401-403 from apps into a sign-in bounce.
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    console.error(JSON.stringify({ level: 'error', msg: 'db_call_failed', op, kind, error: String(err?.message || err) }));
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 });
  }
}
