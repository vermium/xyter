import "dotenv/config";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import logger from "../utils/logger";
import { db, pool } from "./client";

const migrationsFolder = path.join(process.cwd(), "drizzle");

async function markBaselineIfSchemaExists() {
  const journal = JSON.parse(
    fs.readFileSync(path.join(migrationsFolder, "meta/_journal.json"), "utf8"),
  ) as { entries: { tag: string; when: number }[] };
  const entry = journal.entries[0];
  if (!entry) return;

  const sqlText = fs.readFileSync(
    path.join(migrationsFolder, `${entry.tag}.sql`),
    "utf8",
  );
  const hash = createHash("sha256").update(sqlText).digest("hex");
  const client = await pool.connect();

  try {
    const guild = await client.query<{ name: string | null }>(
      `SELECT to_regclass('public."Guild"') AS name`,
    );
    if (!guild.rows[0]?.name) return;

    await client.query(`CREATE SCHEMA IF NOT EXISTS drizzle`);
    await client.query(`CREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations (
      id SERIAL PRIMARY KEY,
      hash text NOT NULL,
      created_at bigint
    )`);
    const applied = await client.query(
      `SELECT id FROM drizzle.__drizzle_migrations LIMIT 1`,
    );
    if (applied.rowCount) return;

    await client.query(
      `INSERT INTO drizzle.__drizzle_migrations (hash, created_at) VALUES ($1, $2)`,
      [hash, entry.when],
    );
  } finally {
    client.release();
  }
}

async function main() {
  await markBaselineIfSchemaExists();
  await migrate(db, { migrationsFolder });
  await pool.end();
}

main().catch((error: unknown) => {
  logger.error({ err: error }, "Database migration failed");
  process.exit(1);
});
