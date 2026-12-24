import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Reveal } from '@/components/Reveal';
import { SaveButton } from '@/components/SaveButton';
import { arabicIndex, num, photoUrl } from '@/lib/format';
import { getGovernorate, getNeighbours } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  try {
    const governorate = await getGovernorate(slug);
    if (!governorate) return { title: 'المحافظة مش موجودة' };
    return {
      title: `${governorate.name_ar} — ${governorate.tagline}`,
      description: `${governorate.name_ar} (${governorate.name_en}): ${governorate.pull_quote}`,
    };
  } catch {
    return { title: 'مدن مصر' };
  }
}

export default async function GovernoratePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  let governorate;
  try {
    governorate = await getGovernorate(slug);
  } catch {
    return (
      <section className="section" style={{ paddingTop: 160 }}>
        <div className="wrap">
          <h1 className="section-title">قاعدة البيانات مش متاحة.</h1>
        </div>
      </section>
    );
  }
  if (!governorate) notFound();

  const { prev, next } = await getNeighbours(slug);
  const hero = governorate.photos.find((p) => p.kind === 'hero');
  const gallery = governorate.photos.filter((p) => p.kind === 'gallery');
  const facts = governorate.facts.filter((f) => f.kind === 'fact');
  const practical = governorate.facts.filter((f) => f.kind === 'practical');
  const unescoCount = governorate.sites.filter((s) => s.unesco).length;

  return (
    <article>
      <section className="city-hero">
        {hero && (
          <img
            src={photoUrl(hero.filename)}
            alt={`${governorate.name_ar} — ${governorate.tagline}`}
            width={1400}
            height={788}
            fetchPriority="high"
          />
        )}
        <div className="wrap">
          <div className="crumbs">
            <a href="/">الرئيسية</a>
            <span>/</span>
            <a href={`/explore?region=${governorate.region_slug}`}>{governorate.region_name_ar}</a>
            <span>/</span>
            <span>{arabicIndex(governorate.sort_order)}</span>
          </div>
          <h1 className="city-title">{governorate.name_ar}</h1>
          <span className="city-en">{governorate.name_en}</span>
          <p className="city-tag">{governorate.tagline}</p>
          <div className="factbar">
            <div className="fact">
              <span>العاصمة</span>
              <b>{governorate.capital_ar}</b>
            </div>
            <div className="fact">
              <span>السكان ({num(governorate.population_year)})</span>
              <b>{num(governorate.population)}</b>
            </div>
            <div className="fact">
              <span>المساحة</span>
              <b>{num(governorate.area_km2)} كم²</b>
            </div>
            <div className="fact">
              <span>الكثافة</span>
              <b>{num(governorate.density_per_km2)} / كم²</b>
            </div>
          </div>
          <div className="city-actions">
            <SaveButton slug={governorate.slug} variant="wide" />
            {unescoCount > 0 && <span className="badge badge--gold">{num(unescoCount)} موقع يونسكو</span>}
            <span className="badge">{num(governorate.site_count)} موقع في القاعدة</span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="intro-grid">
            <Reveal>
              <span className="eyebrow">الحكاية</span>
              <p className="pull">{governorate.pull_quote}</p>
              {governorate.story.map((paragraph) => (
                <p key={paragraph.slice(0, 24)}>{paragraph}</p>
              ))}
            </Reveal>
            <Reveal delay={120} as="aside">
              <div className="info-box">
                {practical.map((fact) => (
                  <div key={fact.id}>
                    <span>{fact.label}</span>
                    <b>{fact.value}</b>
                  </div>
                ))}
              </div>
              {facts.length > 0 && (
                <div className="fact-chips">
                  {facts.map((fact) => (
                    <div key={fact.id} className="fact-chip">
                      <span>{fact.label}</span>
                      <b>{fact.value}</b>
                    </div>
                  ))}
                </div>
              )}
            </Reveal>
          </div>
        </div>
      </section>

      <section className="section" style={{ background: 'var(--paper-2)' }}>
        <div className="wrap">
          <Reveal>
            <span className="eyebrow">محطات</span>
            <h2 className="section-title">لازم تشوفها.</h2>
            <p className="lead">
              {num(governorate.sites.length)} مواقع محفوظة في جدول <code>sites</code>، مربوطة بالمحافظة.
            </p>
          </Reveal>
          <ol className="sights" style={{ marginTop: 'clamp(24px,4vw,40px)' }}>
            {governorate.sites.map((site, i) => (
              <Reveal as="li" key={site.id} delay={i * 40} className="sight">
                <span className="sight-num">{arabicIndex(i + 1)}</span>
                <div>
                  <h3>
                    {site.name_ar}
                    {site.unesco && <span className="tag-unesco">يونسكو</span>}
                  </h3>
                  <p>{site.description}</p>
                  <span className="sight-kind">{site.kind}</span>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {governorate.timeline.length > 0 && (
        <section className="section">
          <div className="wrap">
            <Reveal>
              <span className="eyebrow">خط الزمن</span>
              <h2 className="section-title">محطات في التاريخ.</h2>
            </Reveal>
            <ol className="tl" style={{ marginTop: 'clamp(24px,4vw,40px)' }}>
              {governorate.timeline.map((event, i) => (
                <Reveal as="li" key={event.id} delay={i * 50}>
                  <span className="tl-year">{event.year_label}</span>
                  <p>{event.description}</p>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>
      )}

      {gallery.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <Reveal>
              <span className="eyebrow">صور</span>
              <h2 className="section-title">من {governorate.name_ar}.</h2>
            </Reveal>
            <div className="gal" style={{ marginTop: 'clamp(24px,4vw,40px)' }}>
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
              الصور من ويكيميديا كومنز — التفاصيل والحقوق في <a href="/credits">صفحة المصادر</a>.
            </p>
          </div>
        </section>
      )}

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="pager">
            {prev ? (
              <a href={`/g/${prev.slug}`}>
                <small>المحافظة السابقة</small>
                <b>→ {prev.name_ar}</b>
              </a>
            ) : (
              <span />
            )}
            <a href="/explore" style={{ textAlign: 'center' }}>
              <small>كل المحافظات</small>
              <b>استكشف</b>
            </a>
            {next ? (
              <a href={`/g/${next.slug}`} style={{ textAlign: 'left' }}>
                <small>المحافظة التالية</small>
                <b>{next.name_ar} ←</b>
              </a>
            ) : (
              <span />
            )}
          </div>
        </div>
      </section>
    </article>
  );
}
