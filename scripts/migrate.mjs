#!/usr/bin/env node
// Applies db/schema.sql. Safe to re-run.
//   node scripts/migrate.mjs
//   node scripts/migrate.mjs --reset
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import pg from 'pg';
import { connectionConfig } from './db-config.mjs';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const reset = process.argv.includes('--reset');

const DROP = `
  DROP VIEW IF EXISTS governorate_overview;
  DROP TABLE IF EXISTS shortlists, photos, timeline_events, sites, governorate_facts, governorates, regions CASCADE;
  DROP FUNCTION IF EXISTS set_updated_at() CASCADE;
  DROP FUNCTION IF EXISTS ar_normalize(text) CASCADE;
`;

const client = new pg.Client(connectionConfig());
await client.connect();
try {
  if (reset) {
    console.log('· dropping existing tables');
    await client.query(DROP);
  }
  await client.query(await readFile(path.join(root, 'db', 'schema.sql'), 'utf8'));
  const { rows } = await client.query(`
    SELECT table_name FROM information_schema.tables
     WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
     ORDER BY table_name`);
  console.log('· schema applied. tables:', rows.map((r) => r.table_name).join(', '));
} finally {
  await client.end();
}
