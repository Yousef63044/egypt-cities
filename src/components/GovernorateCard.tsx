import { arabicIndex, compact, photoUrl } from '@/lib/format';
import type { GovernorateCard as Card } from '@/lib/types';
import { SaveButton } from './SaveButton';

export function GovernorateCard({
  item,
  index,
  showSave = true,
}: {
  item: Card;
  index: number;
  showSave?: boolean;
}) {
  return (
    <article className="card">
      <a className="card-link" href={`/g/${item.slug}`}>
        <div className="card-media">
          <img src={photoUrl(item.card_image)} alt={`${item.name_ar} — ${item.tagline}`} width={950} height={1188} loading="lazy" />
        </div>
        <span className="card-num">{arabicIndex(index)}</span>
        <div className="card-body">
          <span className="card-tag">{item.tagline}</span>
          <h3 className="card-title">{item.name_ar}</h3>
          <span className="card-en">{item.name_en}</span>
          <p className="card-line">
            {item.region_name_ar} · {compact(item.population)} نسمة · {item.site_count} مواقع
          </p>
          <span className="card-cta">
            اكتشف المحافظة
            <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
              <path d="M14 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
      </a>
      {showSave && <SaveButton slug={item.slug} />}
    </article>
  );
}
