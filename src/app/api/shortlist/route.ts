import { NextResponse } from 'next/server';
import { addToShortlist, getShortlist, removeFromShortlist, updateShortlistNote } from '@/lib/queries';
import { ensureSessionId, readSessionId } from '@/lib/session';

export const dynamic = 'force-dynamic';

const SLUG = /^[a-z][a-z-]{1,40}$/;

async function body(request: Request): Promise<{ slug?: unknown; note?: unknown }> {
  try {
    return (await request.json()) as { slug?: unknown; note?: unknown };
  } catch {
    return {};
  }
}

/** GET /api/shortlist — the visitor's saved governorates. */
export async function GET() {
  const sessionId = await readSessionId();
  if (!sessionId) return NextResponse.json({ count: 0, data: [] });
  try {
    const data = await getShortlist(sessionId);
    return NextResponse.json({ count: data.length, data }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('GET /api/shortlist failed', error);
    return NextResponse.json({ error: 'قاعدة البيانات مش متاحة دلوقتي.' }, { status: 500 });
  }
}

/** POST /api/shortlist { slug, note? } — save a governorate. */
export async function POST(request: Request) {
  const { slug, note } = await body(request);
  if (typeof slug !== 'string' || !SLUG.test(slug)) {
    return NextResponse.json({ error: 'slug غير صحيح.' }, { status: 400 });
  }
  try {
    const sessionId = await ensureSessionId();
    const result = await addToShortlist(sessionId, slug, typeof note === 'string' ? note : '');
    if (!result.entry) return NextResponse.json({ error: 'المحافظة مش موجودة.' }, { status: 404 });
    return NextResponse.json({ created: result.created, data: result.entry }, { status: result.created ? 201 : 200 });
  } catch (error) {
    console.error('POST /api/shortlist failed', error);
    return NextResponse.json({ error: 'مش قادر أحفظ دلوقتي، جرّب تاني.' }, { status: 500 });
  }
}

/** PATCH /api/shortlist { slug, note } — edit the note on a saved governorate. */
export async function PATCH(request: Request) {
  const { slug, note } = await body(request);
  if (typeof slug !== 'string' || !SLUG.test(slug) || typeof note !== 'string') {
    return NextResponse.json({ error: 'الطلب غير صحيح.' }, { status: 400 });
  }
  const sessionId = await readSessionId();
  if (!sessionId) return NextResponse.json({ error: 'مفيش قائمة محفوظة.' }, { status: 404 });
  try {
    const updated = await updateShortlistNote(sessionId, slug, note);
    if (!updated) return NextResponse.json({ error: 'المحافظة مش في القائمة.' }, { status: 404 });
    return NextResponse.json({ updated: true });
  } catch (error) {
    console.error('PATCH /api/shortlist failed', error);
    return NextResponse.json({ error: 'مش قادر أعدّل دلوقتي.' }, { status: 500 });
  }
}

/** DELETE /api/shortlist?slug=... — remove a governorate from the shortlist. */
export async function DELETE(request: Request) {
  const slug = new URL(request.url).searchParams.get('slug');
  if (!slug || !SLUG.test(slug)) return NextResponse.json({ error: 'slug غير صحيح.' }, { status: 400 });
  const sessionId = await readSessionId();
  if (!sessionId) return NextResponse.json({ error: 'مفيش قائمة محفوظة.' }, { status: 404 });
  try {
    const removed = await removeFromShortlist(sessionId, slug);
    if (!removed) return NextResponse.json({ error: 'المحافظة مش في القائمة.' }, { status: 404 });
    return NextResponse.json({ removed: true });
  } catch (error) {
    console.error('DELETE /api/shortlist failed', error);
    return NextResponse.json({ error: 'مش قادر أمسح دلوقتي.' }, { status: 500 });
  }
}
