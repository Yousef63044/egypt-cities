#!/usr/bin/env node
// Loads db/seed-data.json into Postgres: 6 regions, 27 governorates, their
// sites, timeline, facts and credited photos. Idempotent — re-running updates
// rows in place instead of duplicating them.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import pg from 'pg';
import { connectionConfig } from './db-config.mjs';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const data = JSON.parse(await readFile(path.join(root, 'db', 'seed-data.json'), 'utf8'));

const client = new pg.Client(connectionConfig());
await client.connect();
let count = 0;

try {
  await client.query('BEGIN');

  const regionIds = new Map();
  for (const r of data.regions) {
    const { rows } = await client.query(
      `INSERT INTO regions (slug, name_ar, name_en, blurb, sort_order)
       VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (slug) DO UPDATE
         SET name_ar = EXCLUDED.name_ar, name_en = EXCLUDED.name_en,
             blurb = EXCLUDED.blurb, sort_order = EXCLUDED.sort_order
       RETURNING id`,
      [r.slug, r.name_ar, r.name_en, r.blurb, r.sort_order]
    );
    regionIds.set(r.slug, rows[0].id);
  }

  for (const g of data.governorates) {
    const regionId = regionIds.get(g.region);
    if (!regionId) throw new Error(`unknown region "${g.region}" on ${g.slug}`);

    const { rows } = await client.query(
      `INSERT INTO governorates
         (slug, name_ar, name_en, tagline, region_id, capital_ar, capital_en,
          population, population_year, area_km2, pull_quote, story, sort_order, featured_order)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
       ON CONFLICT (slug) DO UPDATE SET
         name_ar = EXCLUDED.name_ar, name_en = EXCLUDED.name_en, tagline = EXCLUDED.tagline,
         region_id = EXCLUDED.region_id, capital_ar = EXCLUDED.capital_ar,
         capital_en = EXCLUDED.capital_en, population = EXCLUDED.population,
         population_year = EXCLUDED.population_year, area_km2 = EXCLUDED.area_km2,
         pull_quote = EXCLUDED.pull_quote, story = EXCLUDED.story,
         sort_order = EXCLUDED.sort_order, featured_order = EXCLUDED.featured_order
       RETURNING id`,
      [g.slug, g.name_ar, g.name_en, g.tagline, regionId, g.capital_ar, g.capital_en,
       g.population, g.population_year, g.area_km2, g.pull_quote, g.story,
       g.sort_order, g.featured_order]
    );
    const id = rows[0].id;
    count += 1;

    // Children are replaced wholesale: the JSON file is the source of truth.
    for (const table of ['governorate_facts', 'sites', 'timeline_events', 'photos']) {
      await client.query(`DELETE FROM ${table} WHERE governorate_id = $1`, [id]);
    }

    for (const [i, f] of g.facts.entries()) {
      await client.query(
        `INSERT INTO governorate_facts (governorate_id, kind, label, value, sort_order)
         VALUES ($1,$2,$3,$4,$5)`,
        [id, f.kind, f.label, f.value, i]
      );
    }
    for (const s of g.sites) {
      await client.query(
        `INSERT INTO sites (governorate_id, name_ar, kind, description, unesco, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [id, s.name_ar, s.kind, s.description, s.unesco, s.sort_order]
      );
    }
    for (const t of g.timeline) {
      await client.query(
        `INSERT INTO timeline_events (governorate_id, year_label, description, sort_order)
         VALUES ($1,$2,$3,$4)`,
        [id, t.year_label, t.description, t.sort_order]
      );
    }
    for (const [i, p] of g.photos.entries()) {
      await client.query(
        `INSERT INTO photos (governorate_id, filename, kind, caption, credit_name,
                             credit_license, source_title, source_url, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [id, p.filename, p.kind, p.caption, p.credit_name, p.credit_license,
         p.source_title, p.source_url, i]
      );
    }
  }

  await client.query('COMMIT');
} catch (err) {
  await client.query('ROLLBACK');
  console.error('seed failed:', err.message);
  process.exit(1);
}

const { rows: [s] } = await client.query(`
  SELECT (SELECT count(*) FROM governorates) AS governorates,
         (SELECT count(*) FROM regions)      AS regions,
         (SELECT count(*) FROM sites)        AS sites,
         (SELECT count(*) FROM sites WHERE unesco) AS unesco,
         (SELECT count(*) FROM photos)       AS photos,
         (SELECT sum(population) FROM governorates) AS population,
         (SELECT sum(area_km2) FROM governorates)   AS area`);
console.log(`· seeded ${count} governorates in ${s.regions} regions`);
console.log(`· ${s.sites} sites (${s.unesco} UNESCO), ${s.photos} credited photos`);
console.log(`· ${Number(s.population).toLocaleString('en-US')} people over ${Number(s.area).toLocaleString('en-US')} km²`);
await client.end();
