import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool, type PoolClient, type QueryResult } from "pg";
import logger from "../utils/logger";
import * as schema from "./schema";

const LATENCY_THRESHOLD = 1000;

const databaseUrl = process.env.XYTER_DATABASE_URL;

if (!databaseUrl) {
  throw new Error("XYTER_DATABASE_URL is not set");
}

const pool = new Pool({ connectionString: databaseUrl });

function logQuery(started: number, error?: unknown) {
  if (error) {
    logger.error({ err: error }, "Error executing query");
    return;
  }

  const duration = Date.now() - started;
  logger.debug({ duration }, "Database query");

  if (duration > LATENCY_THRESHOLD) {
    logger.warn({ duration }, "High latency query");
  }
}

function observeClient(client: PoolClient) {
  const query = client.query.bind(client) as (...args: unknown[]) => unknown;

  client.query = ((...args: unknown[]) => {
    const started = Date.now();
    const last = args[args.length - 1];

    if (typeof last === "function") {
      const callback = last as (error: unknown, result?: QueryResult) => void;
      args[args.length - 1] = (error: unknown, result?: QueryResult) => {
        logQuery(started, error);
        callback(error, result);
      };
      return query(...args);
    }

    const pending = query(...args);

    if (
      typeof pending !== "object" ||
      pending === null ||
      !("then" in pending) ||
      typeof pending.then !== "function"
    ) {
      return pending;
    }

    return pending.then(
      (result: unknown) => {
        logQuery(started);
        return result;
      },
      (error: unknown) => {
        logQuery(started, error);
        throw error;
      },
    );
  }) as PoolClient["query"];
}

pool.on("connect", observeClient);

export { pool };

export const db = drizzle(pool, { schema });

export type Database = NodePgDatabase<typeof schema>;
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
export type Db = Database | Transaction;
