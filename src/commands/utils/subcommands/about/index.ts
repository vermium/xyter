import { formatDuration, intervalToDuration } from "date-fns";
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  CommandInteraction,
  EmbedBuilder,
  SlashCommandSubcommandBuilder,
} from "discord.js";
import deferReply from "../../../../utils/deferReply";
import { GuildNotFoundError } from "../../../../utils/errors";
import sendResponse from "../../../../utils/sendResponse";

export const builder = (command: SlashCommandSubcommandBuilder) => {
  return command
    .setName("about")
    .setDescription("Get information about the bot and its hosting");
};

export const execute = async (interaction: CommandInteraction) => {
  const { user, guild, client } = interaction;

  await deferReply(interaction, false);
  if (!guild) throw new GuildNotFoundError();

  const guildCount = client.guilds.cache.size;
  const memberCount = client.guilds.cache.reduce(
    (total, cachedGuild) => total + cachedGuild.memberCount,
    0
  );
  const version = process.env.XYTER_VERSION;
  const hostName = process.env.XYTER_BOT_HOSTER_NAME;
  const hostUrl = process.env.XYTER_BOT_HOSTER_URL;

  const fields = [
    field("Servers", guildCount.toLocaleString("en-US")),
    field("Users", memberCount.toLocaleString("en-US")),
    field("Uptime", formatUptime(client.uptime)),
  ];
  if (version) fields.push(field("Version", version));
  if (hostName) {
    fields.push(
      field("Hosted by", hostUrl ? `[${hostName}](${hostUrl})` : hostName)
    );
  }

  const embed = new EmbedBuilder()
    .setAuthor({
      name: client.user?.username ?? "Xyter",
      iconURL: client.user?.displayAvatarURL(),
    })
    .setDescription(
      "A multi-purpose Discord bot by [Zyner](https://zyner.org)."
    )
    .setColor(process.env.XYTER_EMBED_COLOR_SUCCESS)
    .addFields(fields)
    .setFooter({
      text: `Requested by ${user.username}`,
      iconURL: user.displayAvatarURL(),
    })
    .setTimestamp();

  await sendResponse(interaction, {
    embeds: [embed],
    components: [
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        linkButton("Discord Server", "https://go.zyner.org/discord", "💬"),
        linkButton("GitHub", "https://github.com/vermium/xyter")
      ),
    ],
  });
};

const field = (name: string, value: string) => ({
  name,
  value,
  inline: true,
});

const linkButton = (label: string, url: string, emoji?: string) => {
  const button = new ButtonBuilder()
    .setLabel(label)
    .setStyle(ButtonStyle.Link)
    .setURL(url);
  if (emoji) button.setEmoji(emoji);
  return button;
};

const formatUptime = (uptimeMs: number | null) => {
  if (!uptimeMs) return "Less than a minute";

  return (
    formatDuration(intervalToDuration({ start: 0, end: uptimeMs }), {
      format: ["days", "hours", "minutes"],
    }) || "Less than a minute"
  );
};
