import { GuildMember } from "discord.js";
import { and, eq } from "drizzle-orm";
import { db } from "../../db/client";
import { guildMember } from "../../db/schema";
import { IEventOptions } from "../../interfaces/EventOptions";
import logger from "../../utils/logger";

export const options: IEventOptions = {
  type: "on",
};

export const execute = async (member: GuildMember) => {
  const { user, guild } = member;

  try {
    const deleted = await db
      .delete(guildMember)
      .where(
        and(eq(guildMember.guildId, guild.id), eq(guildMember.userId, user.id)),
      )
      .returning();

    if (deleted.length === 0) {
      throw new Error("Record to delete does not exist.");
    }
  } catch (error) {
    logger.error(
      { err: error, guildId: guild.id, userId: user.id },
      "Error deleting guild member",
    );
    // Handle the error appropriately (e.g., sending an error message, etc.)
  }
};
