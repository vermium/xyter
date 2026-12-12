import {
  ChatInputCommandInteraction,
  EmbedBuilder,
  PermissionsBitField,
  SlashCommandSubcommandBuilder,
} from "discord.js";
import { eq } from "drizzle-orm";
import { db } from "../../../../db/client";
import { guildCreditsSettings, guildSettings } from "../../../../db/schema";
import checkPermission from "../../../../utils/checkPermission";
import deferReply from "../../../../utils/deferReply";
import { GuildNotFoundError } from "../../../../utils/errors";
import sendResponse from "../../../../utils/sendResponse";

export const builder = (command: SlashCommandSubcommandBuilder) => {
  return command
    .setName("credits")
    .setDescription(`Configure credits module`)
    .addNumberOption((option) =>
      option
        .setName("work-bonus-chance")
        .setDescription("work-bonus-chance")
        .setRequired(true)
        .setMinValue(0)
        .setMaxValue(100)
    )
    .addNumberOption((option) =>
      option
        .setName("work-penalty-chance")
        .setDescription("work-penalty-chance")
        .setRequired(true)
        .setMinValue(0)
        .setMaxValue(100)
    );
};

export const execute = async (interaction: ChatInputCommandInteraction) => {
  const { guild, options, user } = interaction;

  await deferReply(interaction, true);
  checkPermission(interaction, PermissionsBitField.Flags.ManageGuild);
  if (!guild) throw new GuildNotFoundError();

  const workBonusChance = options.getNumber("work-bonus-chance", true);
  const workPenaltyChance = options.getNumber("work-penalty-chance", true);

  const updatedAt = new Date();
  const upsertGuildCreditsSettings = await db.transaction(async (tx) => {
    const existing = await tx
      .select({ id: guildCreditsSettings.id })
      .from(guildCreditsSettings)
      .where(eq(guildCreditsSettings.id, guild.id))
      .limit(1);

    if (existing.length > 0) {
      const rows = await tx
        .update(guildCreditsSettings)
        .set({ workBonusChance, workPenaltyChance, updatedAt })
        .where(eq(guildCreditsSettings.id, guild.id))
        .returning();
      const row = rows[0];
      if (!row) throw new Error("Failed to update credit settings.");
      return row;
    }

    const rows = await tx
      .insert(guildCreditsSettings)
      .values({
        id: guild.id,
        workBonusChance,
        workPenaltyChance,
        updatedAt,
      })
      .returning();
    const row = rows[0];
    if (!row) throw new Error("Failed to create credit settings.");

    await tx
      .insert(guildSettings)
      .values({
        id: guild.id,
        updatedAt,
        guildCreditsSettingsId: guild.id,
      })
      .onConflictDoUpdate({
        target: guildSettings.id,
        set: { guildCreditsSettingsId: guild.id, updatedAt },
      });

    return row;
  });

  const embedSuccess = new EmbedBuilder()
    .setAuthor({
      name: "Configuration of Credits",
    })
    .setColor(process.env.XYTER_EMBED_COLOR_SUCCESS)
    .setFooter({
      text: `Successfully configured by ${user.username}`,
      iconURL: user.displayAvatarURL(),
    })
    .setTimestamp();

  await sendResponse(interaction, {
    embeds: [
      embedSuccess
        .setDescription("Configuration updated successfully!")
        .addFields(
          {
            name: "Work Bonus Chance",
            value: `${upsertGuildCreditsSettings.workBonusChance}`,
            inline: true,
          },
          {
            name: "Work Penalty Chance",
            value: `${upsertGuildCreditsSettings.workPenaltyChance}`,
            inline: true,
          }
        ),
    ],
  });
};
