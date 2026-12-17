import { Pool } from "pg";

/**
 * One pool per process. Undefined when DATABASE_URL is unset, which is the
 * normal state for local development and for CI: everything that touches the
 * database goes through a repository, and there is an in-memory one for that.
 */
let pool: Pool | undefined;

export function getPool(): Pool | undefined {
  if (pool) return pool;
  const url = process.env.DATABASE_URL;
  if (!url) return undefined;
  pool = new Pool({
    connectionString: url,
    // Explicit, because pg treats a bare sslmode=require as verify-full and
    // warns about it on every connection.
    ssl: { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 10_000,
  });
  return pool;
}

export async function closePool(): Promise<void> {
  if (!pool) return;
  await pool.end();
  pool = undefined;
}
