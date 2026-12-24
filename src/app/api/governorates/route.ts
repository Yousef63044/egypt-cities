import { NextResponse } from 'next/server';
import { listGovernorates, type SortKey } from '@/lib/queries';

export const dynamic = 'force-dynamic';

const SORTS = new Set<SortKey>(['order', 'population', 'area', 'density', 'name']);

/** GET /api/governorates?q=&region=&sort=&unesco=1 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q')?.slice(0, 80) ?? null;
  const region = searchParams.get('region')?.slice(0, 40) ?? null;
  const sortParam = searchParams.get('sort') as SortKey | null;
  const sort: SortKey = sortParam && SORTS.has(sortParam) ? sortParam : 'order';
  const unescoOnly = searchParams.get('unesco') === '1';

  try {
    const data = await listGovernorates({ q, region, sort, unescoOnly });
    return NextResponse.json(
      { count: data.length, query: { q, region, sort, unescoOnly }, data },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('GET /api/governorates failed', error);
    return NextResponse.json({ error: 'قاعدة البيانات مش متاحة دلوقتي.' }, { status: 500 });
  }
}
