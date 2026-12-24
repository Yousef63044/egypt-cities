import { getPool, query, withTransaction } from './db';
import type {
  Fact, GovernorateCard, GovernorateDetail, Neighbour, Photo, Region,
  ShortlistEntry, Site, Stats, TimelineEvent,
} from './types';

export type SortKey = 'order' | 'population' | 'area' | 'density' | 'name';
export type ListOptions = {
  q?: string | null;
  region?: string | null;
  sort?: SortKey;
  unescoOnly?: boolean;
};

// Whitelisted ORDER BY fragments — user input never reaches the SQL string.
const SORT_SQL: Record<SortKey, string> = {
  order: 'v.sort_order ASC',
  population: 'v.population DESC',
  area: 'v.area_km2 DESC',
  density: 'v.density_per_km2 DESC',
  name: 'v.name_ar ASC',
};

const CARD_COLUMNS = `
  v.id, v.slug, v.name_ar, v.name_en, v.tagline, v.capital_ar, v.capital_en,
  v.population, v.population_year, v.area_km2, v.density_per_km2,
  v.sort_order, v.featured_order, v.region_slug, v.region_name_ar, v.region_name_en,
  v.card_image, v.hero_image, v.site_count, v.unesco_count, v.gallery_count
`;

/** Search + filter across all 27 governorates. */
export async function listGovernorates(options: ListOptions = {}): Promise<GovernorateCard[]> {
  const q = options.q?.trim() ? options.q.trim() : null;
  const region = options.region?.trim() ? options.region.trim() : null;
  const sort = SORT_SQL[options.sort ?? 'order'] ?? SORT_SQL.order;

  return query<GovernorateCard>(
    `SELECT ${CARD_COLUMNS}
       FROM governorate_overview v
      WHERE ($1::text IS NULL OR v.region_slug = $1)
        AND (
          $2::text IS NULL
          OR v.search_text LIKE '%' || ar_normalize($2) || '%'
          OR EXISTS (
               SELECT 1 FROM governorates g, unnest(g.story) AS paragraph
                WHERE g.id = v.id
                  AND ar_normalize(paragraph) LIKE '%' || ar_normalize($2) || '%'
             )
          OR EXISTS (
               SELECT 1 FROM sites s
                WHERE s.governorate_id = v.id
                  AND ar_normalize(s.name_ar || ' ' || s.description) LIKE '%' || ar_normalize($2) || '%'
             )
        )
        AND ($3::boolean IS NOT TRUE OR v.unesco_count > 0)
      ORDER BY ${sort}`,
    [region, q, options.unescoOnly ?? false]
  );
}

export async function getGovernorate(slug: string): Promise<GovernorateDetail | null> {
  const [card] = await query<GovernorateCard & { pull_quote: string; story: string[] }>(
    `SELECT ${CARD_COLUMNS}, g.pull_quote, g.story
       FROM governorate_overview v
       JOIN governorates g ON g.id = v.id
      WHERE v.slug = $1`,
    [slug]
  );
  if (!card) return null;

  const [facts, sites, timeline, photos] = await Promise.all([
    query<Fact>(
      `SELECT id, kind, label, value FROM governorate_facts
        WHERE governorate_id = $1 ORDER BY kind DESC, sort_order`, [card.id]),
    query<Site>(
      `SELECT id, name_ar, kind, description, unesco FROM sites
        WHERE governorate_id = $1 ORDER BY sort_order`, [card.id]),
    query<TimelineEvent>(
      `SELECT id, year_label, description FROM timeline_events
        WHERE governorate_id = $1 ORDER BY sort_order`, [card.id]),
    query<Photo>(
      `SELECT id, filename, kind, caption, credit_name, credit_license, source_title, source_url
         FROM photos WHERE governorate_id = $1 ORDER BY kind, sort_order`, [card.id]),
  ]);

  return { ...card, facts, sites, timeline, photos };
}

/** Previous / next governorate in the curated order, via a window function. */
export async function getNeighbours(slug: string): Promise<{ prev: Neighbour | null; next: Neighbour | null }> {
  const [row] = await query<{
    prev_slug: string | null; prev_name: string | null;
    next_slug: string | null; next_name: string | null;
  }>(
    `WITH ordered AS (
       SELECT slug, name_ar,
              lag(slug)    OVER (ORDER BY sort_order) AS prev_slug,
              lag(name_ar) OVER (ORDER BY sort_order) AS prev_name,
              lead(slug)    OVER (ORDER BY sort_order) AS next_slug,
              lead(name_ar) OVER (ORDER BY sort_order) AS next_name
         FROM governorates
     )
     SELECT prev_slug, prev_name, next_slug, next_name FROM ordered WHERE slug = $1`,
    [slug]
  );
  if (!row) return { prev: null, next: null };
  return {
    prev: row.prev_slug ? { slug: row.prev_slug, name_ar: row.prev_name ?? '' } : null,
    next: row.next_slug ? { slug: row.next_slug, name_ar: row.next_name ?? '' } : null,
  };
}

export async function listRegions(): Promise<Region[]> {
  return query<Region>(
    `SELECT r.id, r.slug, r.name_ar, r.name_en, r.blurb, r.sort_order,
            count(g.id)::int AS governorate_count,
            coalesce(sum(g.population), 0)::bigint::int AS population
       FROM regions r
       LEFT JOIN governorates g ON g.region_id = r.id
      GROUP BY r.id
      ORDER BY r.sort_order`
  );
}

export async function getStats(): Promise<Stats> {
  const [row] = await query<Stats>(
    `SELECT (SELECT count(*) FROM governorates)::int              AS governorates,
            (SELECT count(*) FROM regions)::int                   AS regions,
            (SELECT count(*) FROM sites)::int                     AS sites,
            (SELECT count(*) FROM sites WHERE unesco)::int         AS unesco_sites,
            (SELECT count(*) FROM photos)::int                     AS photos,
            (SELECT coalesce(sum(population), 0)::bigint::int FROM governorates) AS population,
            (SELECT coalesce(sum(area_km2), 0)::int FROM governorates)           AS area_km2`
  );
  return row;
}

/** Hero photos for the home-page slideshow, in curated order. */
export async function getFeatured(): Promise<(GovernorateCard & { hero_image: string })[]> {
  return query<GovernorateCard & { hero_image: string }>(
    `SELECT ${CARD_COLUMNS}
       FROM governorate_overview v
      WHERE v.featured_order IS NOT NULL AND v.hero_image IS NOT NULL
      ORDER BY v.featured_order`
  );
}

export async function listCredits(): Promise<
  (Photo & { governorate_name_ar: string; governorate_slug: string })[]
> {
  return query<Photo & { governorate_name_ar: string; governorate_slug: string }>(
    `SELECT p.id, p.filename, p.kind, p.caption, p.credit_name, p.credit_license,
            p.source_title, p.source_url,
            g.name_ar AS governorate_name_ar, g.slug AS governorate_slug
       FROM photos p
       JOIN governorates g ON g.id = p.governorate_id
      ORDER BY g.sort_order, p.kind, p.sort_order`
  );
}

// ------------------------------------------------------------------ shortlist

export async function getShortlist(sessionId: string): Promise<ShortlistEntry[]> {
  return query<ShortlistEntry>(
    `SELECT ${CARD_COLUMNS}, sh.id AS entry_id, sh.note, sh.created_at AS saved_at
       FROM shortlists sh
       JOIN governorate_overview v ON v.id = sh.governorate_id
      WHERE sh.session_id = $1
      ORDER BY sh.created_at DESC`,
    [sessionId]
  );
}

export async function countShortlist(sessionId: string): Promise<number> {
  const [row] = await query<{ count: number }>(
    'SELECT count(*)::int AS count FROM shortlists WHERE session_id = $1',
    [sessionId]
  );
  return row?.count ?? 0;
}

export async function addToShortlist(
  sessionId: string,
  slug: string,
  note = ''
): Promise<{ created: boolean; entry: ShortlistEntry | null }> {
  return withTransaction(async (client) => {
    const gov = await client.query<{ id: number }>('SELECT id FROM governorates WHERE slug = $1', [slug]);
    if (gov.rowCount === 0) return { created: false, entry: null };
    const governorateId = gov.rows[0].id;

    const existing = await client.query(
      'SELECT 1 FROM shortlists WHERE session_id = $1 AND governorate_id = $2',
      [sessionId, governorateId]
    );

    await client.query(
      `INSERT INTO shortlists (session_id, governorate_id, note)
       VALUES ($1, $2, $3)
       ON CONFLICT (session_id, governorate_id)
       DO UPDATE SET note = CASE WHEN EXCLUDED.note = '' THEN shortlists.note ELSE EXCLUDED.note END`,
      [sessionId, governorateId, note.slice(0, 500)]
    );

    const { rows } = await client.query<ShortlistEntry>(
      `SELECT ${CARD_COLUMNS}, sh.id AS entry_id, sh.note, sh.created_at AS saved_at
         FROM shortlists sh
         JOIN governorate_overview v ON v.id = sh.governorate_id
        WHERE sh.session_id = $1 AND sh.governorate_id = $2`,
      [sessionId, governorateId]
    );
    return { created: existing.rowCount === 0, entry: rows[0] ?? null };
  });
}

export async function updateShortlistNote(sessionId: string, slug: string, note: string): Promise<boolean> {
  const { rowCount } = await getPool().query(
    `UPDATE shortlists SET note = $3
      WHERE session_id = $1
        AND governorate_id = (SELECT id FROM governorates WHERE slug = $2)`,
    [sessionId, slug, note.slice(0, 500)]
  );
  return (rowCount ?? 0) > 0;
}

export async function removeFromShortlist(sessionId: string, slug: string): Promise<boolean> {
  const { rowCount } = await getPool().query(
    `DELETE FROM shortlists
      WHERE session_id = $1
        AND governorate_id = (SELECT id FROM governorates WHERE slug = $2)`,
    [sessionId, slug]
  );
  return (rowCount ?? 0) > 0;
}
