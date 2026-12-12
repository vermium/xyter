import {
  ChatInputCommandInteraction,
  EmbedBuilder,
  PermissionsBitField,
  SlashCommandSubcommandBuilder,
} from "discord.js";
import CreditsManager from "../../../../../../handlers/CreditsManager";
import checkPermission from "../../../../../../utils/checkPermission";
import deferReply from "../../../../../../utils/deferReply";
import { GuildNotFoundError } from "../../../../../../utils/errors";
import sendResponse from "../../../../../../utils/sendResponse";

const creditsManager = new CreditsManager();

export const builder = (command: SlashCommandSubcommandBuilder) => {
  return command
    .setName("take")
    .setDescription("Take credits from a user.")
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("The user to take credits from.")
        .setRequired(true)
    )
    .addIntegerOption((option) =>
      option
        .setName("amount")
        .setDescription(`The amount of credits to take.`)
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(2147483647)
    );
};

export const execute = async (
  interaction: ChatInputCommandInteraction
): Promise<void> => {
  const { guild, options, user } = interaction;

  await deferReply(interaction, false);
  checkPermission(interaction, PermissionsBitField.Flags.ManageGuild);
  if (!guild) throw new GuildNotFoundError();

  const discordReceiver = options.getUser("user", true);
  const creditsAmount = options.getInteger("amount", true);

  const embedSuccess = new EmbedBuilder()
    .setColor(process.env.XYTER_EMBED_COLOR_SUCCESS)
    .setAuthor({ name: "💳 Credits Manager" })
    .setDescription(
      `    Successfully took ${creditsAmount} credits to the user.`
    )
    .setFooter({
      text: `Action by ${user.username}`,
      iconURL: user.displayAvatarURL(),
    })
    .setTimestamp();

  await creditsManager.take(guild, discordReceiver, creditsAmount);

  await sendResponse(interaction, { embeds: [embedSuccess] });
};
