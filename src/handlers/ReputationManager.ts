import { eq, sql } from "drizzle-orm";
import { User } from "discord.js";
import { db } from "../db/client";
import { type UserReputation, user, userReputation } from "../db/schema";

class ReputationManager {
  async check(discordUser: User) {
    return db.transaction(async (tx) => {
      const createdUsers = await tx
        .insert(user)
        .values({ id: discordUser.id, updatedAt: new Date() })
        .onConflictDoNothing({ target: user.id })
        .returning();

      if (createdUsers.length > 0) {
        await tx.insert(userReputation).values({
          id: discordUser.id,
          updatedAt: new Date(),
          positive: 0,
          negative: 0,
        });
      }

      const rows = await tx
        .select()
        .from(userReputation)
        .where(eq(userReputation.id, discordUser.id))
        .limit(1);
      const reputation = rows[0];

      if (!reputation) {
        return {
          total: 0,
          positive: 0,
          negative: 0,
        };
      }

      return {
        total: reputation.positive - reputation.negative,
        positive: reputation.positive,
        negative: reputation.negative,
      };
    });
  }

  async repute(discordUser: User, type: "positive" | "negative") {
    let reputation: UserReputation | null = null;

    if (type === "positive") {
      await db
        .insert(user)
        .values({ id: discordUser.id, updatedAt: new Date() })
        .onConflictDoNothing({ target: user.id });

      const rows = await db
        .insert(userReputation)
        .values({
          id: discordUser.id,
          updatedAt: new Date(),
          positive: 1,
          negative: 0,
        })
        .onConflictDoUpdate({
          target: userReputation.id,
          set: {
            positive: sql`${userReputation.positive} + 1`,
            updatedAt: new Date(),
          },
        })
        .returning();
      reputation = rows[0] ?? null;
    }

    if (type === "negative") {
      const rows = await db
        .insert(userReputation)
        .values({
          id: discordUser.id,
          updatedAt: new Date(),
          positive: 0,
          negative: 1,
        })
        .onConflictDoUpdate({
          target: userReputation.id,
          set: {
            negative: sql`${userReputation.negative} + 1`,
            updatedAt: new Date(),
          },
        })
        .returning();
      reputation = rows[0] ?? null;
    }

    return reputation;
  }
}

export default ReputationManager;
