import { Guild, User } from "discord.js";
import upsertGuildMember from "../helpers/upsertGuildMember";
import logger from "../utils/logger";

const handleGuildMemberJoin = async (guild: Guild, user: User) => {
  try {
    await upsertGuildMember(guild, user);
  } catch (error) {
    logger.error(
      { err: error, guildId: guild.id, userId: user.id },
      "Error handling guild member join",
    );
  }
};

export default handleGuildMemberJoin;
