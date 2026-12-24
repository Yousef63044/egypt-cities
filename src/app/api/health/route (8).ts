import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** Uptime check, and proof that a deploy reached the database. */
export async function GET() {
  try {
    const [row] = await query<{ governorates: number }>(
      'SELECT count(*)::int AS governorates FROM governorates'
    );
    return NextResponse.json({ status: 'ok', governorates: row?.governorates ?? 0, time: new Date().toISOString() });
  } catch (error) {
    console.error('GET /api/health failed', error);
    return NextResponse.json({ status: 'error', error: 'database unreachable' }, { status: 503 });
  }
}
