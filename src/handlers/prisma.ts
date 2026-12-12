import { PrismaClient } from "@prisma/client";
import logger from "../utils/logger";

const LATENCY_THRESHOLD = 1000; // Threshold in milliseconds

// Prisma 6.14 removed $use. $extends replaces it, but its client type is not
// assignable to PrismaClient, which the credit helpers require.
const prisma = new PrismaClient().$extends({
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
