import { GuildMember } from "discord.js";
import handleGuildMemberJoin from "../../handlers/handleGuildMemberJoin";
import { IEventOptions } from "../../interfaces/EventOptions";
import logger from "../../utils/logger";

export const options: IEventOptions = {
  type: "on",
};

export const execute = async (member: GuildMember) => {
  const { user, guild } = member;

  logger.info(
    {
      guildId: guild.id,
      guildName: guild.name,
      userId: user.id,
      userTag: user.tag,
    },
    "User joined guild",
  );

  await handleGuildMemberJoin(guild, user);
};
