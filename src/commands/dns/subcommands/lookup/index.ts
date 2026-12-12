import { addSeconds } from "date-fns";
import {
  ChatInputCommandInteraction,
  EmbedBuilder,
  SlashCommandSubcommandBuilder,
} from "discord.js";
import { lookup as geoLookup } from "geoip-lite";
import dns from "node:dns/promises";
import { default as CooldownManager } from "../../../../handlers/CooldownManager";
import generateCooldownName from "../../../../helpers/generateCooldownName";
import deferReply from "../../../../utils/deferReply";
import sendResponse from "../../../../utils/sendResponse";

const cooldownManager = new CooldownManager();
const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

export const builder = (
  command: SlashCommandSubcommandBuilder
): SlashCommandSubcommandBuilder => {
  return command
    .setName("lookup")
    .setDescription("Lookup a domain or IP.")
    .addStringOption((option) =>
      option
        .setName("query")
        .setDescription("The query you want to look up.")
        .setRequired(true)
    );
};

export const execute = async (
  interaction: ChatInputCommandInteraction
): Promise<void> => {
  await deferReply(interaction, false);

  const { user, guild, options } = interaction;
  const query = options.getString("query", true);

  try {
    const { address } = await dns.lookup(query);
    const hostname = await resolveHostname(query, address);
    const geo = geoLookup(address);
    const location = coordinates(geo?.ll);
    const located = Boolean(
      geo?.city || geo?.region || geo?.country || geo?.timezone || location
    );

    const fields = [field("IP", literal(address))];
    if (hostname) fields.push(field("Hostname", literal(hostname)));
    if (geo?.city) fields.push(field("City", geo.city));
    if (geo?.region) {
      fields.push(field("Region", placeName(geo.country, geo.region)));
    }
    if (geo?.country) fields.push(field("Country", placeName(geo.country)));
    if (location) fields.push(field("Location", location));
    if (geo?.timezone) fields.push(field("Timezone", geo.timezone));
    if (located && geo?.area) {
      fields.push(field("Accuracy", `${geo.area.toLocaleString("en-US")} km`));
    }

    await sendResponse(interaction, {
      embeds: [
        new EmbedBuilder()
          .setAuthor({ name: "DNS lookup" })
          .setDescription(
            located
              ? null
              : "No public location for this address. It may be private or missing from the local database."
          )
          .setColor(process.env.EMBED_COLOR_SUCCESS)
          .addFields(fields)
          .setFooter({
            text: `Requested by ${user.username}`,
            iconURL: user.displayAvatarURL(),
          })
          .setTimestamp(),
      ],
    });

    await cooldownManager.setCooldown(
      await generateCooldownName(interaction),
      guild || null,
      user,
      addSeconds(new Date(), 5)
    );
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code === "ENOTFOUND") {
      throw new Error(
        `Sorry, we couldn't find the address for the requested query: ${query}.`
      );
    } else {
      throw error;
    }
  }
};

const field = (name: string, value: string) => ({
  name,
  value,
  inline: true,
});

// Discord reads :100: inside an IPv6 address as an emoji shortcode.
const literal = (value: string) => `\`${value.replace(/`/g, "")}\``;

const resolveHostname = async (query: string, address: string) => {
  try {
    const names = await dns.reverse(address);
    if (names[0]) return names[0];
  } catch {
    // Many addresses have no reverse record.
  }

  return query === address ? undefined : query;
};

const coordinates = (ll?: [number, number]) => {
  if (!ll?.every((value) => Number.isFinite(value))) return;
  return ll.join(", ");
};

const placeName = (country: string, region?: string) => {
  const code = region ? `${country}-${region}` : country;

  try {
    return regionNames.of(code) ?? region ?? country;
  } catch {
    // Subdivision codes such as US-CA are not display names.
    return region ?? country;
  }
};
