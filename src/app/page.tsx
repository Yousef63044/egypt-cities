import { GovernorateCard } from '@/components/GovernorateCard';
import { HeroSlideshow } from '@/components/HeroSlideshow';
import { Reveal } from '@/components/Reveal';
import { compact, num, photoUrl } from '@/lib/format';
import { getFeatured, getStats, listCredits, listGovernorates, listRegions } from '@/lib/queries';
import type { GovernorateCard as Card, Region, Stats } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  let featured: (Card & { hero_image: string })[] = [];
  let cards: Card[] = [];
  let regions: Region[] = [];
  let stats: Stats | null = null;
  let photos: Awaited<ReturnType<typeof listCredits>> = [];

  try {
    [featured, cards, regions, stats, photos] = await Promise.all([
      getFeatured(),
      listGovernorates({ sort: 'order' }),
      listRegions(),
      getStats(),
      listCredits(),
    ]);
  } catch {
    return (
      <section className="section" style={{ paddingTop: 160 }}>
        <div className="wrap">
          <span className="eyebrow">مشكلة في الاتصال</span>
          <h1 className="section-title">قاعدة البيانات مش متاحة.</h1>
          <p className="lead">
            الصفحات بتتقرأ من Postgres. شغّل <code>npm run db:migrate</code> ثم <code>npm run db:seed</code>،
            وتأكد إن <code>DATABASE_URL</code> مظبوط.
          </p>
        </div>
      </section>
    );
  }

  const gallery = photos.filter((p) => p.kind === 'gallery').slice(0, 4);

  return (
    <>
      <HeroSlideshow slides={featured} />

      <section className="section">
        <div className="wrap">
          <div className="intro-grid">
            <Reveal>
              <span className="eyebrow">الحكاية</span>
              <h2 className="section-title">مصر مش مكان واحد.</h2>
              <p className="lead">
                من أهرامات الجيزة في الشمال الشرقي، لقلعة قايتباي على البحر، لطيبة القديمة في الجنوب،
                لجبال سيناء وبحيرات الفيوم. ٢٧ محافظة، وكل واحدة منها بتحكي مصر بشكل مختلف تمامًا.
              </p>
              <p>
                كل رقم في الصفحة دي جاي من قاعدة بيانات: السكان والمساحة والكثافة والعاصمة والمواقع.
                ابحث وفلتر وحدّد المحافظات اللي تهمك، وقائمتك بتتحفظ وترجع لها في أي وقت.
              </p>
              <div className="intro-actions">
                <a className="btn" href="/explore">
                  استكشف المحافظات
                </a>
                <a className="btn btn--ghost" href="/about">
                  كيف بُني الموقع
                </a>
              </div>
            </Reveal>
            <Reveal delay={120}>
              <div className="stats">
                <div className="stat">
                  <b>{num(stats?.governorates ?? 0)}</b>
                  <span>محافظة في قاعدة البيانات</span>
                </div>
                <div className="stat">
                  <b>{compact(stats?.population ?? 0)}</b>
                  <span>نسمة (تقدير ٢٠٢٣)</span>
                </div>
                <div className="stat">
                  <b>{compact(stats?.area_km2 ?? 0)}</b>
                  <span>كم² مساحة</span>
                </div>
                <div className="stat">
                  <b>{num(stats?.sites ?? 0)}</b>
                  <span>
                    موقع في جدول منفصل · منها {num(stats?.unesco_sites ?? 0)} يونسكو
                  </span>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="section section--tight" id="regions">
        <div className="wrap">
          <Reveal>
            <span className="eyebrow">الأقاليم</span>
            <h2 className="section-title">ستة أقاليم.</h2>
            <p className="lead">كل إقليم بيجمع محافظات متقاربة في الجغرافيا والطابع.</p>
          </Reveal>
          <div className="region-grid">
            {regions.map((region, i) => (
              <Reveal key={region.slug} delay={i * 60} as="div">
                <a className="region-card" href={`/explore?region=${region.slug}`}>
                  <span className="region-count">{num(region.governorate_count)} محافظة</span>
                  <h3>{region.name_ar}</h3>
                  <span className="region-en">{region.name_en}</span>
                  <p>{region.blurb}</p>
                  <span className="region-pop">{compact(region.population)} نسمة</span>
                </a>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="cities">
        <div className="wrap">
          <Reveal>
            <span className="eyebrow">المحافظات</span>
            <h2 className="section-title">٢٧ محافظة، ٢٧ حكاية.</h2>
            <p className="lead">كل كارت بيتقرأ من قاعدة البيانات، وفيه زرار يحفظ المحافظة في قائمتك.</p>
          </Reveal>
          <div className="cards" style={{ marginTop: 'clamp(24px,4vw,44px)' }}>
            {cards.map((item, i) => (
              <GovernorateCard key={item.slug} item={item} index={i + 1} />
            ))}
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="wrap">
          <Reveal>
            <span className="eyebrow">صور</span>
            <h2 className="section-title">من عدسة المصوّرين.</h2>
            <p className="lead">كل صورة في الموقع لها مصدر وترخيص واضح، ومكتوب اسم صاحبها.</p>
          </Reveal>
          <div className="strip">
            {gallery.map((photo) => (
              <figure key={photo.id}>
                <img src={photoUrl(photo.filename)} alt={photo.caption} width={950} height={713} loading="lazy" />
                <figcaption>
                  {photo.caption}
                  <small>
                    {photo.credit_name} — {photo.credit_license}
                  </small>
                </figcaption>
              </figure>
            ))}
          </div>
          <p className="fineprint">
            الصور من ويكيميديا كومنز، والتفاصيل والحقوق في <a href="/credits">صفحة المصادر</a>.
          </p>
        </div>
      </section>

      <section className="section about">
        <div className="wrap about-grid">
          <Reveal>
            <span className="eyebrow">عن المشروع</span>
            <h2 className="section-title">مدن مصر.</h2>
            <p className="lead">
              مشروع تعريفي بمحافظات مصر الـ٢٧: صور حقيقية، معلومات موثّقة، وصفحة لكل محافظة — بس المرة
              دي المحتوى كله في قاعدة بيانات، والصفحات بتتبني منها.
            </p>
          </Reveal>
          <Reveal delay={120}>
            <p>
              الواجهة بـ Next.js (App Router) وReact، والبيانات في PostgreSQL: جدول للمحافظات، وجدول
              منفصل للمواقع الأثرية، وآخر للصور بحقوقها، وقائمة محفوظة لكل زائر.
            </p>
            <p>
              الأرقام مستندة لمصادر منشورة: تقديرات الجهاز المركزي للتعبئة العامة والإحصاء (٢٠٢٣)،
              وقوائم اليونسكو للتراث العالمي. التفاصيل في <a href="/credits">صفحة المصادر</a>.
            </p>
            <p style={{ marginBottom: 0 }}>
              <a href="/about">اقرأ كيف بُني الموقع ←</a>
            </p>
          </Reveal>
        </div>
      </section>
    </>
  );
}
