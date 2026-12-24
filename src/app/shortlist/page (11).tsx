import type { Metadata } from 'next';
import { GovernorateCard } from '@/components/GovernorateCard';
import { ShortlistEditor } from '@/components/ShortlistEditor';
import { num } from '@/lib/format';
import { getShortlist } from '@/lib/queries';
import { readSessionId } from '@/lib/session';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'قائمتك', description: 'المحافظات اللي حفظتها، مع ملاحظاتك.' };

export default async function ShortlistPage() {
  const sessionId = await readSessionId();
  let entries: Awaited<ReturnType<typeof getShortlist>> = [];

  try {
    if (sessionId) entries = await getShortlist(sessionId);
  } catch {
    return (
      <section className="section" style={{ paddingTop: 160 }}>
        <div className="wrap">
          <h1 className="section-title">قاعدة البيانات مش متاحة.</h1>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="page-head">
        <div className="wrap">
          <span className="eyebrow">قائمتك</span>
          <h1 className="section-title">
            {entries.length > 0 ? `${num(entries.length)} محافظة محفوظة.` : 'قائمتك فاضية.'}
          </h1>
          <p className="lead">
            القائمة بتتحفظ في قاعدة البيانات ومرتبطة بجهازك من خلال كوكي مجهول — مفيش حساب ومفيش تسجيل.
          </p>
        </div>
      </section>

      <section className="section section--tight">
        <div className="wrap">
          {entries.length === 0 ? (
            <div className="empty">
              <p>ابدأ من صفحة الاستكشاف، ودوس على أيقونة الحفظ في أي كارت.</p>
              <a className="btn" href="/explore">
                استكشف المحافظات
              </a>
            </div>
          ) : (
            <div className="shortlist-list">
              {entries.map((entry, i) => (
                <div key={entry.entry_id} className="shortlist-item">
                  <GovernorateCard item={entry} index={i + 1} showSave={false} />
                  <ShortlistEditor slug={entry.slug} initialNote={entry.note} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
