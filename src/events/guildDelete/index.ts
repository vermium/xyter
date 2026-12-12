import { Guild } from "discord.js";
import { eq } from "drizzle-orm";
import { db } from "../../db/client";
import { guild as guildTable } from "../../db/schema";
import { IEventOptions } from "../../interfaces/EventOptions";
import logger from "../../utils/logger";

export const options: IEventOptions = {
  type: "on",
};

export const execute = async (guild: Guild) => {
  const guildId = guild.id; // Assuming guild.id is the unique ID of the guild

  try {
    // Delete the Guild model
    await db.delete(guildTable).where(eq(guildTable.id, guildId));

    logger.info({ guildId }, "Deleted guild and related records");
  } catch (error) {
    logger.error({ err: error, guildId }, "Error executing guild deletion");
    // Handle the error appropriately (e.g., logging, sending an error message, etc.)
  }
};
