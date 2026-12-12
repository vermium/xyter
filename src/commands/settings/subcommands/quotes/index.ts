import {
  ChatInputCommandInteraction,
  EmbedBuilder,
  PermissionsBitField,
  SlashCommandSubcommandBuilder,
} from "discord.js";
import { eq } from "drizzle-orm";
import { db } from "../../../../db/client";
import { guildQuotesSettings, guildSettings } from "../../../../db/schema";
import checkPermission from "../../../../utils/checkPermission";
import deferReply from "../../../../utils/deferReply";
import { GuildNotFoundError } from "../../../../utils/errors";
import sendResponse from "../../../../utils/sendResponse";

export const builder = (command: SlashCommandSubcommandBuilder) => {
  return command
    .setName("quotes")
    .setDescription("Configure quotes module")
    .addBooleanOption((option) =>
      option.setName("status").setDescription("Status").setRequired(true)
    )
    .addChannelOption((option) =>
      option.setName("channel").setDescription("channel").setRequired(true)
    );
};

export const execute = async (interaction: ChatInputCommandInteraction) => {
  const { guild, options, user } = interaction;

  await deferReply(interaction, true);
  checkPermission(interaction, PermissionsBitField.Flags.ManageGuild);
  if (!guild) throw new GuildNotFoundError();

  const quoteStatus = options.getBoolean("status", true);
  const quoteChannel = options.getChannel("channel", true);

  const updatedAt = new Date();
  const upsertGuildQuotesSettings = await db.transaction(async (tx) => {
    const existing = await tx
      .select({ id: guildQuotesSettings.id })
      .from(guildQuotesSettings)
      .where(eq(guildQuotesSettings.id, guild.id))
      .limit(1);

    if (existing.length > 0) {
      const rows = await tx
        .update(guildQuotesSettings)
        .set({
          quoteChannelId: quoteChannel.id,
          status: quoteStatus,
          updatedAt,
        })
        .where(eq(guildQuotesSettings.id, guild.id))
        .returning();
      const row = rows[0];
      if (!row) throw new Error("Failed to update quote settings.");
      return row;
    }

    const rows = await tx
      .insert(guildQuotesSettings)
      .values({
        id: guild.id,
        quoteChannelId: quoteChannel.id,
        status: quoteStatus,
        updatedAt,
      })
      .returning();
    const row = rows[0];
    if (!row) throw new Error("Failed to create quote settings.");

    await tx
      .insert(guildSettings)
      .values({
        id: guild.id,
        updatedAt,
        guildQuotesSettingsId: guild.id,
      })
      .onConflictDoUpdate({
        target: guildSettings.id,
        set: { guildQuotesSettingsId: guild.id, updatedAt },
      });

    return row;
  });

  const embedSuccess = new EmbedBuilder()
    .setAuthor({
      name: "Configuration of Quotes",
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
        .addFields({
          name: "Status",
          value: `${upsertGuildQuotesSettings.status}`,
          inline: true,
        })
        .addFields({
          name: "Channel ID",
          value: `${upsertGuildQuotesSettings.quoteChannelId}`,
          inline: true,
        }),
    ],
  });
};
