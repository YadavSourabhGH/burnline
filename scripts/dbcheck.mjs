/**
 * Connectivity check for the database, run by hand:
 *   PG_FILE=/path/to/secret node scripts/dbcheck.mjs
 * Reads the connection string from a file rather than an argument so it never
 * lands in shell history, prints nothing but the server version and a write
 * round trip, and drops the table it created.
 */
import fs from "node:fs";
import pg from "pg";

const url = fs.readFileSync(process.env.PG_FILE, "utf8").trim();
const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });

try {
  await client.connect();
  const info = await client.query("select version() as v, current_database() as db, current_user as usr");
  const row = info.rows[0];
  console.log("connected:", row.db, "| user:", row.usr, "|", String(row.v).slice(0, 30));
  await client.query("create table if not exists _burnline_probe (id int primary key, note text)");
  await client.query(
    "insert into _burnline_probe (id, note) values (1, 'ok') on conflict (id) do update set note = excluded.note",
  );
  const read = await client.query("select note from _burnline_probe where id = 1");
  console.log("write+read:", read.rows[0].note);
  await client.query("drop table _burnline_probe");
  console.log("cleanup: ok");
} catch (error) {
  console.log("DB ERROR:", String(error.message).replace(/postgres(ql)?:\/\/[^\s]+/g, "<redacted>"));
} finally {
  await client.end().catch(() => {});
}
