// Shared Postgres settings for the CLI scripts.
// Uses DATABASE_URL, or the standard PG* variables as a fallback.
export function connectionConfig() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    if (!process.env.PGHOST && !process.env.PGDATABASE) {
      console.error(
        '\n  DATABASE_URL is not set.\n' +
          '  Copy .env.example to .env and point it at your Postgres database,\n' +
          '  or export DATABASE_URL=postgres://user:pass@host:5432/dbname\n'
      );
      process.exit(1);
    }
    return {};
  }
  const local = /localhost|127\.0\.0\.1/.test(connectionString);
  const noSsl = /[?&]sslmode=disable/.test(connectionString);
  return { connectionString, ssl: local || noSsl ? undefined : { rejectUnauthorized: false } };
}
