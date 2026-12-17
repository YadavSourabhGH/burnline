/**
 * Applies src/lib/db/schema.sql. Run by hand, once per environment:
 *   PG_FILE=/path/to/secret node scripts/migrate.mjs
 * The schema is idempotent, so running it twice is safe.
 */
import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const url = process.env.DATABASE_URL ?? fs.readFileSync(process.env.PG_FILE, "utf8").trim();
const sql = fs.readFileSync(path.join(process.cwd(), "src/lib/db/schema.sql"), "utf8");
const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });

try {
  await client.connect();
  await client.query(sql);
  const { rows } = await client.query(
    `select table_name from information_schema.tables
     where table_schema = 'public' order by table_name`,
  );
  console.log("applied. tables:", rows.map((row) => row.table_name).join(", "));
} catch (error) {
  console.log("MIGRATION ERROR:", String(error.message).replace(/postgres(ql)?:\/\/[^\s]+/g, "<redacted>"));
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
