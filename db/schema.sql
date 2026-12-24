-- مدن مصر / Egypt Cities — PostgreSQL schema
-- Apply with: npm run db:migrate        (safe to re-run)
-- Reset with: npm run db:migrate -- --reset

BEGIN;

-- ---------------------------------------------------------------- helpers

-- Arabic-aware normalisation used by search. Alef variants, teh marbuta,
-- alef maqsura, tashkeel and tatweel collapse, so "اسكندرية" matches "الإسكندرية".
CREATE OR REPLACE FUNCTION ar_normalize(txt text)
RETURNS text
LANGUAGE sql
IMMUTABLE
STRICT
PARALLEL SAFE
AS $$
  SELECT translate(
           regexp_replace(lower(coalesce(txt, '')), '[\u064B-\u0652\u0670\u0640]', '', 'g'),
           'أإآٱةىؤئ',
           'ااااهيوي'
         );
$$;

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- Trigram index for fast substring search; optional so the schema also loads
-- on Postgres builds without contrib.
DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_trgm;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'pg_trgm unavailable, skipping trigram index (search still works)';
END;
$$;

-- ---------------------------------------------------------------- tables

CREATE TABLE IF NOT EXISTS regions (
  id          smallserial PRIMARY KEY,
  slug        text        NOT NULL UNIQUE,
  name_ar     text        NOT NULL,
  name_en     text        NOT NULL,
  blurb       text        NOT NULL DEFAULT '',
  sort_order  smallint    NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS governorates (
  id               serial PRIMARY KEY,
  slug             text          NOT NULL UNIQUE,
  name_ar          text          NOT NULL,
  name_en          text          NOT NULL,
  tagline          text          NOT NULL DEFAULT '',
  region_id        smallint      NOT NULL REFERENCES regions(id) ON DELETE RESTRICT,
  capital_ar       text          NOT NULL,
  capital_en       text          NOT NULL,
  population       integer       NOT NULL CHECK (population >= 0),
  population_year  smallint      NOT NULL DEFAULT 2023,
  area_km2         numeric(10,2) NOT NULL CHECK (area_km2 > 0),
  density_per_km2  numeric(10,1) GENERATED ALWAYS AS (round(population / area_km2, 1)) STORED,
  pull_quote       text          NOT NULL DEFAULT '',
  story            text[]        NOT NULL DEFAULT '{}',
  sort_order       smallint      NOT NULL DEFAULT 0,
  featured_order   smallint,               -- position in the home-page slideshow
  created_at       timestamptz   NOT NULL DEFAULT now(),
  updated_at       timestamptz   NOT NULL DEFAULT now(),
  -- one normalised haystack the search endpoint can LIKE against
  search_text      text GENERATED ALWAYS AS (
                     ar_normalize(name_ar || ' ' || name_en || ' ' ||
                                  capital_ar || ' ' || capital_en || ' ' || tagline)
                   ) STORED
);

CREATE TABLE IF NOT EXISTS governorate_facts (
  id              serial PRIMARY KEY,
  governorate_id  integer  NOT NULL REFERENCES governorates(id) ON DELETE CASCADE,
  kind            text     NOT NULL CHECK (kind IN ('fact', 'practical')),
  label           text     NOT NULL,
  value           text     NOT NULL,
  sort_order      smallint NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sites (
  id              serial PRIMARY KEY,
  governorate_id  integer  NOT NULL REFERENCES governorates(id) ON DELETE CASCADE,
  name_ar         text     NOT NULL,
  name_en         text,
  kind            text     NOT NULL DEFAULT 'موقع',
  description     text     NOT NULL DEFAULT '',
  unesco          boolean  NOT NULL DEFAULT false,
  sort_order      smallint NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS timeline_events (
  id              serial PRIMARY KEY,
  governorate_id  integer  NOT NULL REFERENCES governorates(id) ON DELETE CASCADE,
  year_label      text     NOT NULL,
  description     text     NOT NULL DEFAULT '',
  sort_order      smallint NOT NULL DEFAULT 0
);

-- Every image in the project, with its Wikimedia Commons credit.
CREATE TABLE IF NOT EXISTS photos (
  id              serial PRIMARY KEY,
  governorate_id  integer  NOT NULL REFERENCES governorates(id) ON DELETE CASCADE,
  filename        text     NOT NULL,
  kind            text     NOT NULL CHECK (kind IN ('hero', 'card', 'gallery')),
  caption         text     NOT NULL DEFAULT '',
  credit_name     text     NOT NULL DEFAULT '',
  credit_license  text     NOT NULL DEFAULT '',
  source_title    text,
  source_url      text,
  sort_order      smallint NOT NULL DEFAULT 0,
  UNIQUE (governorate_id, filename)
);

-- A visitor's saved shortlist, keyed by an anonymous session cookie.
CREATE TABLE IF NOT EXISTS shortlists (
  id              serial PRIMARY KEY,
  session_id      text     NOT NULL,
  governorate_id  integer  NOT NULL REFERENCES governorates(id) ON DELETE CASCADE,
  note            text     NOT NULL DEFAULT '' CHECK (length(note) <= 500),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (session_id, governorate_id)
);

-- ---------------------------------------------------------------- indexes

CREATE INDEX IF NOT EXISTS governorates_region_idx  ON governorates (region_id);
CREATE INDEX IF NOT EXISTS governorates_order_idx   ON governorates (sort_order);
CREATE INDEX IF NOT EXISTS governorates_pop_idx     ON governorates (population DESC);
CREATE INDEX IF NOT EXISTS sites_governorate_idx    ON sites (governorate_id);
CREATE INDEX IF NOT EXISTS sites_unesco_idx         ON sites (governorate_id) WHERE unesco;
CREATE INDEX IF NOT EXISTS timeline_gov_idx         ON timeline_events (governorate_id);
CREATE INDEX IF NOT EXISTS photos_governorate_idx   ON photos (governorate_id, kind, sort_order);
CREATE INDEX IF NOT EXISTS facts_governorate_idx    ON governorate_facts (governorate_id, kind, sort_order);
CREATE INDEX IF NOT EXISTS shortlists_session_idx   ON shortlists (session_id);

DO $$
BEGIN
  EXECUTE 'CREATE INDEX IF NOT EXISTS governorates_search_trgm
             ON governorates USING gin (search_text gin_trgm_ops)';
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'trigram index skipped: %', SQLERRM;
END;
$$;

-- ---------------------------------------------------------------- triggers

DROP TRIGGER IF EXISTS governorates_touch ON governorates;
CREATE TRIGGER governorates_touch
  BEFORE UPDATE ON governorates
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS shortlists_touch ON shortlists;
CREATE TRIGGER shortlists_touch
  BEFORE UPDATE ON shortlists
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------- read model

-- Everything a card needs, in one place: the app reads this for grids,
-- filters and the region summary.
DROP VIEW IF EXISTS governorate_overview;
CREATE VIEW governorate_overview AS
SELECT
  g.id, g.slug, g.name_ar, g.name_en, g.tagline,
  g.capital_ar, g.capital_en, g.population, g.population_year,
  g.area_km2, g.density_per_km2, g.sort_order, g.featured_order, g.search_text,
  r.slug AS region_slug, r.name_ar AS region_name_ar, r.name_en AS region_name_en,
  card.filename AS card_image,
  hero.filename AS hero_image,
  (SELECT count(*) FROM sites s WHERE s.governorate_id = g.id)                        AS site_count,
  (SELECT count(*) FROM sites s WHERE s.governorate_id = g.id AND s.unesco)           AS unesco_count,
  (SELECT count(*) FROM photos p WHERE p.governorate_id = g.id AND p.kind = 'gallery') AS gallery_count
FROM governorates g
JOIN regions r ON r.id = g.region_id
LEFT JOIN LATERAL (
  SELECT filename FROM photos p WHERE p.governorate_id = g.id AND p.kind = 'card' LIMIT 1
) card ON true
LEFT JOIN LATERAL (
  SELECT filename FROM photos p WHERE p.governorate_id = g.id AND p.kind = 'hero' LIMIT 1
) hero ON true;

COMMIT;
