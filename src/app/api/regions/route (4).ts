import { NextResponse } from 'next/server';
import { listRegions } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return NextResponse.json({ data: await listRegions() });
  } catch (error) {
    console.error('GET /api/regions failed', error);
    return NextResponse.json({ error: 'قاعدة البيانات مش متاحة دلوقتي.' }, { status: 500 });
  }
}
