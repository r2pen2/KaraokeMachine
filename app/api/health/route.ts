import { NextResponse } from 'next/server';
import { isConfigured } from '../../../lib/server/firebaseAdmin';

export const dynamic = 'force-dynamic';

export function GET() {
  return NextResponse.json({ ok: true, database: isConfigured() ? 'configured' : 'missing' });
}
