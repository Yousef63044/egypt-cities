import type { Metadata } from 'next';
import { ExploreClient } from '@/components/ExploreClient';
import { listGovernorates, listRegions, type SortKey } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'استكشف المحافظات',
  description: 'ابحث وفلتر في محافظات مصر الـ٢٧ بالسكان والمساحة والإقليم والمواقع المسجّلة في اليونسكو.',
};

const SORTS: SortKey[] = ['order', 'population', 'area', 'density', 'name'];

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; region?: string; sort?: string; unesco?: string }>;
}) {
  const params = await searchParams;
  const sort = (SORTS.includes(params.sort as SortKey) ? params.sort : 'order') as SortKey;
  const query = { q: params.q ?? '', region: params.region ?? '', sort, unescoOnly: params.unesco === '1' };

  try {
    const [regions, results] = await Promise.all([
      listRegions(),
      listGovernorates({ q: query.q, region: query.region, sort: query.sort, unescoOnly: query.unescoOnly }),
    ]);

    return (
      <>
        <section className="page-head">
          <div className="wrap">
            <span className="eyebrow">استكشف</span>
            <h1 className="section-title">دوّر وفلتر.</h1>
            <p className="lead">
              البحث بيمشي على الاسم والعاصمة والحكاية والمواقع. الفلاتر والترتيب بيتمّوا في قاعدة البيانات
              عبر <code>/api/governorates</code>.
            </p>
          </div>
        </section>
        <section className="section section--tight">
          <div className="wrap">
            <ExploreClient regions={regions} initialResults={results} initialQuery={query} />
          </div>
        </section>
      </>
    );
  } catch {
    return (
      <section className="section" style={{ paddingTop: 160 }}>
        <div className="wrap">
          <h1 className="section-title">قاعدة البيانات مش متاحة.</h1>
          <p className="lead">شغّل migrate وseed وتأكد من DATABASE_URL.</p>
        </div>
      </section>
    );
  }
}
