import { addDays, startOfDay } from "date-fns";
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
  return command.setName("daily").setDescription("Claim your daily treasure!");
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

  const dailyBonusAmount = creditSettings.dailyBonusAmount;
  const userEconomy = await creditsManager.give(guild, user, dailyBonusAmount);

  const embed = new EmbedBuilder()
    .setColor(process.env.XYTER_EMBED_COLOR_SUCCESS)
    .setAuthor({
      name: "🌟 Daily Treasure Claimed",
    })
    .setThumbnail(user.displayAvatarURL())
    .setDescription(
      `You've just claimed your daily treasure of **${dailyBonusAmount} credits**! 🎉\nEmbark on an epic adventure and spend your riches wisely.\n\n💰 **Your balance**: ${userEconomy.balance} credits`
    )
    .setFooter({
      text: `Claimed by ${user.username}`,
      iconURL: user.displayAvatarURL() || "",
    })
    .setTimestamp();

  await sendResponse(interaction, { embeds: [embed] });

  await cooldownManager.setCooldown(
    await generateCooldownName(interaction),
    guild,
    user,
    startOfDay(addDays(new Date(), 1))
  );
};
