import { Pool, type PoolClient, type QueryResultRow } from 'pg';

// One pool per process. Next.js reloads modules in development, so the pool is
// stashed on globalThis instead of being recreated on every reload.
const globalForDb = globalThis as unknown as { __egyptCitiesPool?: Pool };

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      'DATABASE_URL is not set. Copy .env.example to .env, or set it in your host environment.'
    );
  }
  const isLocal = /localhost|127\.0\.0\.1/.test(connectionString);
  const sslDisabled = /[?&]sslmode=disable/.test(connectionString);
  return new Pool({
    connectionString,
    max: Number(process.env.PGPOOL_MAX ?? 5),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    ssl: isLocal || sslDisabled ? undefined : { rejectUnauthorized: false },
  });
}

export function getPool(): Pool {
  if (!globalForDb.__egyptCitiesPool) globalForDb.__egyptCitiesPool = createPool();
  return globalForDb.__egyptCitiesPool;
}

/** Run a parameterised query. Always $1 placeholders, never string interpolation. */
export async function query<T extends QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  const result = await getPool().query<T>(text, params as never[]);
  return result.rows;
}

/** Run several statements in one transaction. */
export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const value = await fn(client);
    await client.query('COMMIT');
    return value;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
