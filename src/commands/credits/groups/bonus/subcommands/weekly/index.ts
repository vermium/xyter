import { addWeeks, startOfDay } from "date-fns";
import {
  ChatInputCommandInteraction,
  EmbedBuilder,
  SlashCommandSubcommandBuilder,
} from "discord.js";
import CooldownManager from "../../../../../../handlers/CooldownManager";
import CreditsManager from "../../../../../../handlers/CreditsManager";
import { db } from "../../../../../../db/client";
import { guildCreditsSettings } from "../../../../../../db/schema";
import generateCooldownName from "../../../../../../helpers/generateCooldownName";
import deferReply from "../../../../../../utils/deferReply";
import {
  GuildNotFoundError,
  UserNotFoundError,
} from "../../../../../../utils/errors";
import sendResponse from "../../../../../../utils/sendResponse";

const cooldownManager = new CooldownManager();
const creditsManager = new CreditsManager();

export const builder = (command: SlashCommandSubcommandBuilder) => {
  return command
    .setName("weekly")
    .setDescription("Claim your weekly treasure!");
};

export const execute = async (interaction: ChatInputCommandInteraction) => {
  const { guild, user } = interaction;

  await deferReply(interaction, false);
  if (!guild) throw new GuildNotFoundError();
  if (!user) throw new UserNotFoundError();

  const updatedAt = new Date();
  const creditSettings = (
    await db
      .insert(guildCreditsSettings)
      .values({ id: guild.id, updatedAt })
      .onConflictDoUpdate({
        target: guildCreditsSettings.id,
        set: { updatedAt },
      })
      .returning()
  )[0];
  if (!creditSettings) throw new Error("Failed to load credit settings.");

  const weeklyBonusAmount = creditSettings.weeklyBonusAmount;
  const userEconomy = await creditsManager.give(guild, user, weeklyBonusAmount);

  const embed = new EmbedBuilder()
    .setColor(process.env.XYTER_EMBED_COLOR_SUCCESS)
    .setAuthor({
      name: "🌟 Weekly Treasure Claimed",
    })
    .setThumbnail(user.displayAvatarURL())
    .setDescription(
      `You've just claimed your weekly treasure of **${weeklyBonusAmount} credits**! 🎉\nEmbark on an epic adventure and spend your riches wisely.\n\n💰 **Your balance**: ${userEconomy.balance} credits`
    )
    .setFooter({
      text: `Claimed by ${user.username}`,
      iconURL: user.displayAvatarURL() || "",
    })
    .setTimestamp();

  await sendResponse(interaction, { embeds: [embed] });

  const cooldownName = await generateCooldownName(interaction);
  await cooldownManager.setCooldown(
    cooldownName,
    guild,
    user,
    startOfDay(addWeeks(new Date(), 1))
  );
};
