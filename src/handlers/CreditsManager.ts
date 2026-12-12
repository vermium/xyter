import { and, desc, eq, sql } from "drizzle-orm";
import { Guild, User } from "discord.js";
import { type Db, db } from "../db/client";
import { ensureGuildMember } from "../db/members";
import { guildMemberCredit } from "../db/schema";
import logger from "../utils/logger";

type BalanceChange =
  | { kind: "keep" }
  | { kind: "set"; value: number }
  | { kind: "increment"; value: number }
  | { kind: "decrement"; value: number };

const creditMatch = (guildId: string, userId: string) =>
  and(
    eq(guildMemberCredit.guildId, guildId),
    eq(guildMemberCredit.userId, userId),
  );

async function upsertCredit(
  database: Db,
  guildId: string,
  userId: string,
  change: BalanceChange,
  createBalance = 0,
) {
  await ensureGuildMember(database, guildId, userId);

  const balance =
    change.kind === "keep"
      ? sql`${guildMemberCredit.balance}`
      : change.kind === "set"
        ? change.value
        : change.kind === "increment"
          ? sql`${guildMemberCredit.balance} + ${change.value}`
          : sql`${guildMemberCredit.balance} - ${change.value}`;

  const rows = await database
    .insert(guildMemberCredit)
    .values({ guildId, userId, balance: createBalance })
    .onConflictDoUpdate({
      target: [guildMemberCredit.guildId, guildMemberCredit.userId],
      set: { balance },
    })
    .returning();
  const recipient = rows[0];

  if (!recipient) throw new Error("No recipient available");

  return recipient;
}

async function findCredit(database: Db, guildId: string, userId: string) {
  const rows = await database
    .select()
    .from(guildMemberCredit)
    .where(creditMatch(guildId, userId))
    .limit(1);

  return rows[0];
}

class CreditsManager {
  async validateTransaction(guild: Guild, user: User, amount: number) {
    if (!guild) {
      throw new Error("Credits are only available for guilds.");
    }

    if (amount <= 0) {
      throw new Error("You cannot make a transaction below 1 credit.");
    }

    if (amount > 2147483647) {
      throw new Error("The maximum allowed credits is 2,147,483,647.");
    }

    if (user.bot) {
      throw new Error("Bots cannot participate in transactions.");
    }
  }

  async balance(guild: Guild, user: User) {
    return await db.transaction(async (tx) => {
      return upsertCredit(tx, guild.id, user.id, { kind: "keep" });
    });
  }

  async give(guild: Guild, user: User, amount: number) {
    try {
      logger.debug(
        `Starting give transaction for guild: ${guild.id}, user: ${user.id}`,
      );

      const recipient = await db.transaction(async (tx) => {
        await this.validateTransaction(guild, user, amount);

        const existingRecipient = await findCredit(tx, guild.id, user.id);

        if (existingRecipient && existingRecipient.balance > 2147483647) {
          throw new Error(
            "Oops! That's more credits than the user can have. The maximum allowed is 2,147,483,647.",
          );
        }

        return upsertCredit(
          tx,
          guild.id,
          user.id,
          { kind: "increment", value: amount },
          amount,
        );
      });

      logger.debug(
        `Give transaction completed for guild: ${guild.id}, user: ${user.id}`,
      );

      return recipient;
    } catch (error) {
      logger.error(
        { err: error, guildId: guild.id, userId: user.id },
        "Error in give transaction",
      );
      throw error;
    }
  }

  async take(guild: Guild, user: User, amount: number) {
    try {
      logger.debug(
        `Starting take transaction for guild: ${guild.id}, user: ${user.id}`,
      );

      const recipient = await db.transaction(async (tx) => {
        await this.validateTransaction(guild, user, amount);

        const existingRecipient = await findCredit(tx, guild.id, user.id);

        if (!existingRecipient || existingRecipient.balance < amount) {
          throw new Error("Insufficient credits for the transaction.");
        }

        return upsertCredit(
          tx,
          guild.id,
          user.id,
          { kind: "decrement", value: amount },
          -amount,
        );
      });

      logger.debug(
        `Take transaction completed for guild: ${guild.id}, user: ${user.id}`,
      );

      return recipient;
    } catch (error) {
      logger.error(
        { err: error, guildId: guild.id, userId: user.id },
        "Error in take transaction",
      );
      throw error;
    }
  }

  async set(guild: Guild, user: User, amount: number) {
    try {
      logger.debug(
        `Starting set transaction for guild: ${guild.id}, user: ${user.id}`,
      );

      const recipient = await db.transaction(async (tx) => {
        await this.validateTransaction(guild, user, amount);

        return upsertCredit(
          tx,
          guild.id,
          user.id,
          { kind: "set", value: amount },
          amount,
        );
      });

      logger.debug(
        `Set transaction completed for guild: ${guild.id}, user: ${user.id}`,
      );

      return recipient;
    } catch (error) {
      logger.error(
        { err: error, guildId: guild.id, userId: user.id },
        "Error in set transaction",
      );
      throw error;
    }
  }

  async transfer(guild: Guild, fromUser: User, toUser: User, amount: number) {
    if (fromUser.id === toUser.id) {
      throw new Error("The sender and receiver cannot be the same user.");
    }

    try {
      const fromTransaction = await findCredit(db, guild.id, fromUser.id);

      if (!fromTransaction) {
        throw new Error("Failed to fetch the sender's transaction record.");
      }

      let toTransaction = await findCredit(db, guild.id, toUser.id);

      if (!toTransaction) {
        toTransaction = await upsertCredit(db, guild.id, toUser.id, {
          kind: "keep",
        });
      }

      if (fromTransaction.balance < amount) {
        throw new Error("The sender does not have enough credits.");
      }

      await this.validateTransaction(guild, toUser, amount);

      let adjustedAmount = amount;
      let overflowAmount = 0;

      if (toTransaction.balance + amount > 2147483647) {
        adjustedAmount = 2147483647 - toTransaction.balance;
        overflowAmount = amount - adjustedAmount;
      }

      await db.transaction(async (tx) => {
        const debited = await tx
          .update(guildMemberCredit)
          .set({
            balance: sql`${guildMemberCredit.balance} - ${amount}`,
          })
          .where(creditMatch(guild.id, fromUser.id))
          .returning();

        if (debited.length === 0) {
          throw new Error("Failed to update the sender's credit balance.");
        }

        if (adjustedAmount > 0) {
          await upsertCredit(
            tx,
            guild.id,
            toUser.id,
            { kind: "increment", value: adjustedAmount },
            adjustedAmount,
          );
        }

        if (overflowAmount > 0) {
          const refunded = await tx
            .update(guildMemberCredit)
            .set({
              balance: sql`${guildMemberCredit.balance} + ${overflowAmount}`,
            })
            .where(creditMatch(guild.id, fromUser.id))
            .returning();

          if (refunded.length === 0) {
            throw new Error("Failed to update the sender's credit balance.");
          }
        }
      });

      const updatedFromTransaction = await findCredit(
        db,
        guild.id,
        fromUser.id,
      );
      const updatedToTransaction = await findCredit(db, guild.id, toUser.id);

      if (!updatedFromTransaction) {
        throw new Error(
          "Failed to fetch the updated sender's transaction record.",
        );
      }

      if (!updatedToTransaction) {
        throw new Error(
          "Failed to fetch the updated recipient's transaction record.",
        );
      }

      return {
        transferredAmount: adjustedAmount,
        fromTransaction: updatedFromTransaction,
        toTransaction: updatedToTransaction,
      };
    } catch (error: unknown) {
      logger.error(
        {
          err: error,
          guildId: guild.id,
          senderId: fromUser.id,
          recipientId: toUser.id,
        },
        "Error in transfer transaction",
      );
      throw error;
    }
  }

  async topUsers(guild: Guild, userAmount: number) {
    const topUsers = await db
      .select()
      .from(guildMemberCredit)
      .where(eq(guildMemberCredit.guildId, guild.id))
      .orderBy(desc(guildMemberCredit.balance))
      .limit(userAmount);

    // 2. Verify that there are some top users.
    if (!topUsers) throw new Error("No top users found");

    // 3. Return top users.
    return topUsers;
  }

  async upsertGuildMember(guild: Guild, user: User) {
    await ensureGuildMember(db, guild.id, user.id);
  }
}

export default CreditsManager;
