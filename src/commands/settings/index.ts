import { ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";

import {
  SubcommandHandlers,
  executeSubcommand,
} from "../../handlers/executeSubcommand";
import * as credits from "./subcommands/credits";
import * as quotes from "./subcommands/quotes";

const subcommandHandlers: SubcommandHandlers = {
  credits: credits.execute,
  quotes: quotes.execute,
};

export const builder = new SlashCommandBuilder()
  .setName("settings")
  .setDescription("Manage guild configurations.")
  .setDMPermission(false)
  .addSubcommand(credits.builder)
  .addSubcommand(quotes.builder);

export const execute = async (interaction: ChatInputCommandInteraction) => {
  await executeSubcommand(interaction, subcommandHandlers);
};
