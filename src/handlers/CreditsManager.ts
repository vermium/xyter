import { Prisma } from "@prisma/client";
import { Guild, User } from "discord.js";
import logger from "../utils/logger";
import prisma from "./prisma";

type CreditClient = Pick<
  Prisma.TransactionClient,
  "guildMember" | "guildMemberCredit"
>;

const creditWhere = (guildId: string, userId: string) => ({
  guildId_userId: { guildId, userId },
});

async function ensureGuildMember(
  db: CreditClient,
  guildId: string,
  userId: string,
) {
  await db.guildMember.upsert({
    where: creditWhere(guildId, userId),
    update: {},
    create: {
      guild: {
        connectOrCreate: {
          where: { id: guildId },
          create: { id: guildId },
        },
      },
      user: {
        connectOrCreate: {
          where: { id: userId },
          create: { id: userId },
        },
      },
    },
  });
}

async function upsertCredit(
  db: CreditClient,
  guildId: string,
  userId: string,
  update: {
    balance?: number | { increment: number } | { decrement: number };
  },
  createBalance = 0,
) {
  await ensureGuildMember(db, guildId, userId);

  return db.guildMemberCredit.upsert({
    where: creditWhere(guildId, userId),
    update,
    create: {
      guildId,
      userId,
      balance: createBalance,
    },
  });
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
    return await prisma.$transaction(async (tx) => {
      const recipient = await upsertCredit(tx, guild.id, user.id, {});

      if (!recipient) throw new Error("No recipient available");

      return recipient;
    });
  }

  async give(guild: Guild, user: User, amount: number) {
    try {
      logger.debug(
        `Starting give transaction for guild: ${guild.id}, user: ${user.id}`,
      );

      const recipient = await prisma.$transaction(async (tx) => {
        await this.validateTransaction(guild, user, amount);

        const existingRecipient = await tx.guildMemberCredit.findUnique({
          where: creditWhere(guild.id, user.id),
        });

        if (existingRecipient && existingRecipient.balance > 2147483647) {
          throw new Error(
            "Oops! That's more credits than the user can have. The maximum allowed is 2,147,483,647.",
          );
        }

        return upsertCredit(
          tx,
          guild.id,
          user.id,
          { balance: { increment: amount } },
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

      const recipient = await prisma.$transaction(async (tx) => {
        await this.validateTransaction(guild, user, amount);

        const existingRecipient = await tx.guildMemberCredit.findUnique({
          where: creditWhere(guild.id, user.id),
        });

        if (!existingRecipient || existingRecipient.balance < amount) {
          throw new Error("Insufficient credits for the transaction.");
        }

        return upsertCredit(
          tx,
          guild.id,
          user.id,
          { balance: { decrement: amount } },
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

      const recipient = await prisma.$transaction(async (tx) => {
        await this.validateTransaction(guild, user, amount);

        return upsertCredit(tx, guild.id, user.id, { balance: amount }, amount);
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
      const fromTransaction = await prisma.guildMemberCredit.findFirst({
        where: {
          guildId: guild.id,
          userId: fromUser.id,
        },
      });

      if (!fromTransaction) {
        throw new Error("Failed to fetch the sender's transaction record.");
      }

      let toTransaction = await prisma.guildMemberCredit.findUnique({
        where: creditWhere(guild.id, toUser.id),
      });

      if (!toTransaction) {
        toTransaction = await upsertCredit(prisma, guild.id, toUser.id, {});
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

      await prisma.$transaction(async (tx) => {
        await tx.guildMemberCredit.update({
          where: creditWhere(guild.id, fromUser.id),
          data: {
            balance: {
              decrement: amount,
            },
          },
        });

        if (adjustedAmount > 0) {
          await upsertCredit(
            tx,
            guild.id,
            toUser.id,
            { balance: { increment: adjustedAmount } },
            adjustedAmount,
          );
        }

        if (overflowAmount > 0) {
          await tx.guildMemberCredit.update({
            where: creditWhere(guild.id, fromUser.id),
            data: {
              balance: {
                increment: overflowAmount,
              },
            },
          });
        }
      });

      const updatedFromTransaction = await prisma.guildMemberCredit.findFirst({
        where: {
          guildId: guild.id,
          userId: fromUser.id,
        },
      });

      const updatedToTransaction = await prisma.guildMemberCredit.findFirst({
        where: {
          guildId: guild.id,
          userId: toUser.id,
        },
      });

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
    } catch (error: any) {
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
    return await prisma.$transaction(async (tx) => {
      const topUsers = await prisma.guildMemberCredit.findMany({
        where: {
          guildId: guild.id,
        },
        orderBy: {
          balance: "desc",
        },
        take: userAmount,
      });

      // 2. Verify that there are some top users.
      if (!topUsers) throw new Error("No top users found");

      // 3. Return top users.
      return topUsers;
    });
  }

  async upsertGuildMember(guild: Guild, user: User) {
    await ensureGuildMember(prisma, guild.id, user.id);
  }
}

export default CreditsManager;
