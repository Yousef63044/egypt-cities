# مدن مصر — Egypt Cities

دليل لمحافظات مصر الـ٢٧ مبني كتطبيق كامل: واجهة عربية RTL، خادم، وقاعدة بيانات PostgreSQL.
المحتوى كله (المحافظات، المواقع، الصور وحقوقها) بيتقرأ من قاعدة البيانات، والصفحات بتتبني منها —
مفيش بيانات محفوظة جوه الكود.

A full-stack guide to Egypt's 27 governorates: Next.js (App Router) + PostgreSQL, Arabic RTL,
every page rendered from a query, with a search API and a per-visitor shortlist that writes to the database.

![الصفحة الرئيسية](docs/home.jpg)

---

## 1. Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 (App Router, React Server Components) |
| Language | TypeScript (strict) |
| Database | PostgreSQL 14+ (any host: Neon, Supabase, Railway, RDS, local) |
| Driver | `pg` (node-postgres) — plain parameterised SQL, no ORM |
| Styling | Hand-written CSS with design tokens (`src/app/globals.css`), Amiri + IBM Plex Sans Arabic via `next/font` |
| State | Server Components for reads, small client components for interaction |

No CSS framework and no ORM on purpose: the schema and the queries are visible and reviewable.

## 2. Quick start

```bash
# 1. install
npm install

# 2. point at a Postgres database
cp .env.example .env          # then edit DATABASE_URL
# DATABASE_URL=postgres://user:pass@host:5432/egypt_cities

# 3. create the tables, then load the 27 governorates
npm run db:migrate
npm run db:seed

# 4. run it
npm run dev                   # http://localhost:3000
```

Production:

```bash
npm run build
npm start
```

`npm run db:reset` drops the tables and reloads everything from scratch.
`npm run typecheck` runs `tsc --noEmit`.

Both scripts read `DATABASE_URL`. Localhost connections skip SSL; any other host gets
`ssl: { rejectUnauthorized: false }` unless the URL contains `sslmode=disable`.

## 3. Schema

```
regions 1 ──── * governorates 1 ──── * sites
                              ├──── * timeline_events
                              ├──── * governorate_facts
                              ├──── * photos
                              └──── * shortlists * ──── 1 (anonymous session cookie)
```

| Table | Holds |
| --- | --- |
| `regions` | 6 regions (Greater Cairo, Delta, Canal Cities, Sinai, Upper Egypt, Frontier), each with a blurb |
| `governorates` | name (ar/en), tagline, region FK, capital (ar/en), population + year, area, `story text[]`, pull quote, sort order, `featured_order` for the slideshow |
| `sites` | key places per governorate: name, kind (معبد/متحف/أثر/طبيعة…), description, `unesco` flag |
| `timeline_events` | dated milestones per governorate |
| `governorate_facts` | short facts and practical info (`kind = 'fact' | 'practical'`) |
| `photos` | every image with its Commons credit: filename, kind (hero/card/gallery), caption, author, licence, source URL |
| `shortlists` | one row per visitor per governorate: session id, note (≤500 chars), timestamps, unique on `(session_id, governorate_id)` |

Things the schema does on its own:

* `density_per_km2` — `GENERATED ALWAYS AS (round(population / area_km2, 1)) STORED`.
* `search_text` — generated, normalised haystack of name + capital + tagline.
* `ar_normalize(text)` — SQL function that folds أ إ آ ٱ → ا, ة → ه, ى → ي and strips tashkeel/tatweel,
  so `اسكندرية` finds `الإسكندرية`.
* `governorate_overview` — a view joining region, card/hero photo and counts (`site_count`,
  `unesco_count`, `gallery_count`) so every list query reads one place.
* `set_updated_at()` + triggers on `governorates` and `shortlists`.
* Indexes on region, sort order, population, every FK, a partial index for UNESCO sites, and a
  `pg_trgm` GIN index on `search_text` (created only if the extension is available).
* Foreign keys cascade: deleting a governorate removes its sites, timeline, facts, photos and shortlist rows.

## 4. Seed data

`db/seed-data.json` holds the whole dataset; `scripts/seed.mjs` loads it and is idempotent
(upsert by slug, children replaced in one transaction).

* 27 governorates, 6 regions, 135 sites (7 UNESCO), 141 credited photos.
* Population and area: CAPMAS estimate of 1 July 2023, via citypopulation.de.
  The totals reconcile with the national figures: 105,174,090 people over 996,602 km².
* Photos: Wikimedia Commons, each with author, licence and the file's Commons URL in the `photos` table
  and on `/credits`.
* Prose and sites: the original static project, <https://yousef63044.github.io/egypt-tower/>.

## 5. API

All handlers live in `src/app/api/**/route.ts`, return JSON, and use parameterised SQL.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/governorates?q=&region=&sort=&unesco=1` | Search (name, capital, tagline, story, sites), filter, sort |
| `GET` | `/api/governorates/[slug]` | One governorate with sites, timeline, facts, photos, prev/next |
| `GET` | `/api/regions` | Regions with governorate counts and population |
| `GET` | `/api/stats` | Totals for the home page |
| `GET` | `/api/shortlist` | The visitor's saved governorates |
| `POST` | `/api/shortlist` | Save one — body `{ "slug": "luxor", "note": "..." }` |
| `PATCH` | `/api/shortlist` | Update the note — body `{ "slug": "...", "note": "..." }` |
| `DELETE` | `/api/shortlist?slug=luxor` | Remove one |
| `GET` | `/api/health` | `{ status, governorates, time }` — confirms a deploy reached the database |

`sort` accepts `order` (curated), `population`, `area`, `density`, `name`; anything else falls back to
`order`. The ORDER BY is chosen from a whitelist, never built from user input.

```bash
curl -s 'localhost:3000/api/governorates?q=اسكندرية' | jq '.count'
curl -s 'localhost:3000/api/governorates?region=delta&sort=population' | jq '.data[0].name_ar'
curl -s -c jar.txt -X POST localhost:3000/api/shortlist \
  -H 'Content-Type: application/json' -d '{"slug":"luxor","note":"وادي الملوك"}'
```

## 6. The interactive feature

Two things read and write through the API:

* **Search and filter** (`/explore`) — debounced calls to `/api/governorates`, region chips, UNESCO
  toggle, sort select, URL kept in sync so a filtered view can be shared.
* **Shortlist** (`/shortlist`) — save from any card, edit a note, remove. Stored server-side in
  `shortlists`, keyed by an anonymous httpOnly cookie (`et_sid`, a UUID). No accounts, no email,
  and the client keeps the optimistic state in one shared context (`src/components/shortlist-context.tsx`).

![الاستكشاف](docs/explore.jpg)

## 7. Project layout

```
db/schema.sql            tables, functions, triggers, indexes, read model
db/seed-data.json        27 governorates + regions, the seed source of truth
scripts/migrate.mjs      applies schema.sql (--reset to drop first)
scripts/seed.mjs         loads seed-data.json idempotently
src/app/                 routes: /, /explore, /g/[slug], /shortlist, /credits, /about, /api/*
src/components/          header, footer, hero slideshow, cards, save button, explore client
src/lib/                 db pool, typed queries, session cookie, Arabic number formatting
public/img/              141 WebP photos
docs/                    screenshots used in this README
```

## 8. Deploying

The app only needs two things from the host: `DATABASE_URL` and a Node runtime.

* **Vercel (or any Node host):** import the repo, add `DATABASE_URL`, build with `npm run build`.
  Run `npm run db:migrate && npm run db:seed` once against the production database from your machine.
* **Database:** create a Postgres instance (Neon and Supabase both have free tiers), copy its
  connection string into `DATABASE_URL`. If the host requires SSL, nothing else is needed.
* **Check it:** after deploying, open `/api/health` — it should return `{"status":"ok","governorates":27}`.
* No secret is committed. `.env` is git-ignored; `.env.example` documents the single variable.

## 9. Notes and known limits

* Pinned to Next 15.5.4. `npm audit` flags CVE-2025-66478 for this line; upgrade to a patched release
  (`npm i next@15.5.31` or later) before a public launch. Nothing in this code depends on the
  vulnerable path, but the dependency should still be bumped.
* Images are plain `<img>` tags rather than `next/image`: the photos are pre-sized WebP, and this
  keeps the app deployable as a static export or behind any CDN without an image optimiser.
* The shortlist is device-scoped by cookie. Clearing cookies loses it — by design, since there are no accounts.
* Seed prose is editorial (Egyptian colloquial Arabic); the numbers are the sourced part.
