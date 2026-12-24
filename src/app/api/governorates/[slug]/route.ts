import { NextResponse } from 'next/server';
import { getGovernorate, getNeighbours } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const governorate = await getGovernorate(slug);
    if (!governorate) return NextResponse.json({ error: 'المحافظة مش موجودة.' }, { status: 404 });
    return NextResponse.json({ data: governorate, ...(await getNeighbours(slug)) });
  } catch (error) {
    console.error('GET /api/governorates/[slug] failed', error);
    return NextResponse.json({ error: 'قاعدة البيانات مش متاحة دلوقتي.' }, { status: 500 });
  }
}
