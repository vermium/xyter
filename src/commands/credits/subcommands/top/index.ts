import {
  CommandInteraction,
  EmbedBuilder,
  SlashCommandSubcommandBuilder,
} from "discord.js";
import CreditsManager from "../../../../handlers/CreditsManager";
import deferReply from "../../../../utils/deferReply";
import { GuildNotFoundError } from "../../../../utils/errors";
import sendResponse from "../../../../utils/sendResponse";

const creditsManager = new CreditsManager();
const medals = ["🥇", "🥈", "🥉"];

export const builder = (command: SlashCommandSubcommandBuilder) => {
  return command
    .setName("top")
    .setDescription("View the top users in the server.");
};

export const execute = async (interaction: CommandInteraction) => {
  const { guild, user } = interaction;

  await deferReply(interaction, false);
  if (!guild) throw new GuildNotFoundError();

  const topTen = await creditsManager.topUsers(guild, 10);
  const ranked = topTen.filter((account) => account.balance > 0);

  const embed = new EmbedBuilder()
    .setAuthor({ name: `🏅 ${guild.name}` })
    .setColor(process.env.XYTER_EMBED_COLOR_SUCCESS)
    .setDescription(
      ranked.length
        ? ranked
            .map((account, index) => formatRank(index, account, user.id))
            .join("\n")
        : "Nobody in this server has credits yet."
    )
    .setFooter({
      text: `Requested by ${user.username}`,
      iconURL: user.displayAvatarURL(),
    })
    .setTimestamp();

  await sendResponse(interaction, { embeds: [embed] });
};

const formatRank = (
  index: number,
  account: { userId: string; balance: number },
  requesterId: string
) => {
  const position = index + 1;
  const marker = medals[index] ?? `**${position}.**`;
  const balance = account.balance.toLocaleString("en-US");
  const you = account.userId === requesterId ? " — you" : "";

  return `${marker} <@${account.userId}> · ${balance}${you}`;
};
