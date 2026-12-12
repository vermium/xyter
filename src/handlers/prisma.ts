import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../generated/prisma/client";
import logger from "../utils/logger";

const LATENCY_THRESHOLD = 1000; // Threshold in milliseconds

const databaseUrl = process.env.XYTER_DATABASE_URL;

if (!databaseUrl) {
  throw new Error("XYTER_DATABASE_URL is not set");
}

// $extends logs queries. Its return type is not assignable to PrismaClient,
// which the credit helpers require.
const prisma = new PrismaClient({
  adapter: new PrismaMariaDb(databaseUrl),
}).$extends({
  query: {
    async $allOperations({ model, operation, args, query }) {
      const before = Date.now();
      try {
        const result = await query(args);
        const duration = Date.now() - before;

        logger.debug(
          { duration, model, action: operation },
          `Query ${model}.${operation} took ${duration}ms`,
        );

        if (duration > LATENCY_THRESHOLD) {
          logger.warn(
            { duration, model, action: operation },
            `High latency query: ${model}.${operation}`,
          );
        }

        return result;
      } catch (error) {
        logger.error(
          { err: error, model, action: operation },
          `Error executing query ${model}.${operation}`,
        );

        throw error;
      }
    },
  },
}) as unknown as PrismaClient;

export default prisma;
