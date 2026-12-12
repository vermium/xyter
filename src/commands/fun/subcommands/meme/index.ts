import axios from "axios";
import { addSeconds } from "date-fns";
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChatInputCommandInteraction,
  EmbedBuilder,
  SlashCommandSubcommandBuilder,
} from "discord.js";
import CooldownManager from "../../../../handlers/CooldownManager";
import generateCooldownName from "../../../../helpers/generateCooldownName";
import deferReply from "../../../../utils/deferReply";
import logger from "../../../../utils/logger";
import sendResponse from "../../../../utils/sendResponse";

const cooldownManager = new CooldownManager();
const klipyApiBase = "https://api.klipy.com/api/v1";

interface KlipyRendition {
  url?: string;
}

interface KlipySize {
  webp?: KlipyRendition;
  png?: KlipyRendition;
}

interface KlipyMeme {
  slug?: string;
  title?: string;
  file?: {
    hd?: KlipySize;
    md?: KlipySize;
    sm?: KlipySize;
    xs?: KlipySize;
  };
}

interface KlipyTrendingResponse {
  result?: boolean;
  data?: {
    data?: KlipyMeme[];
  };
}

interface PickedMeme {
  meme: KlipyMeme;
  imageUrl: string;
  pageUrl: string;
}

export const builder = (command: SlashCommandSubcommandBuilder) => {
  return command.setName("meme").setDescription("A random meme from KLIPY");
};

export const execute = async (
  interaction: ChatInputCommandInteraction
): Promise<void> => {
  await deferReply(interaction, false);

  const { channel, guild, user } = interaction;

  let picked: PickedMeme | undefined;
  try {
    picked = await fetchTrendingMeme(
      user.id,
      interaction.locale,
      channelIsNsfw(channel)
    );
  } catch (error) {
    logger.error({ err: safeKlipyError(error) }, "Failed to fetch a KLIPY meme");
    throw new Error(
      "Sorry, we couldn't fetch a meme at the moment. Please try again later.",
      { cause: error }
    );
  }

  if (!picked) {
    await sendResponse(
      interaction,
      "Sorry, we couldn't find a meme at the moment. Please try again."
    );
    return;
  }

  await sendResponse(interaction, {
    embeds: [createEmbed(picked)],
    components: [createButtons(picked.pageUrl)],
  });

  await cooldownManager.setCooldown(
    await generateCooldownName(interaction),
    guild || null,
    user,
    addSeconds(new Date(), 5)
  );
};

function channelIsNsfw(
  channel: ChatInputCommandInteraction["channel"]
): boolean {
  if (!channel) return false;

  if (channel.isThread()) {
    const parent = channel.parent;
    return parent !== null && "nsfw" in parent && parent.nsfw;
  }

  return "nsfw" in channel && channel.nsfw;
}

async function fetchTrendingMeme(
  customerId: string,
  locale: string,
  allowNsfw: boolean
): Promise<PickedMeme | undefined> {
  const apiKey = process.env.XYTER_KLIPY_API_KEY;
  if (!apiKey) {
    throw new Error("XYTER_KLIPY_API_KEY is not set");
  }

  const params: Record<string, string | number> = {
    per_page: 50,
    customer_id: customerId,
    content_filter: allowNsfw ? "off" : "high",
  };
  const region = klipyLocale(locale);
  if (region) params.locale = region;

  const { data } = await axios.get<KlipyTrendingResponse>(
    `${klipyApiBase}/${encodeURIComponent(apiKey)}/static-memes/trending`,
    { params, timeout: 10000 }
  );

  const usable = (data.data?.data ?? []).flatMap((meme) => {
    const imageUrl = renditionUrl(meme.file);
    if (!meme.slug || !imageUrl) return [];
    return [
      {
        meme,
        imageUrl,
        pageUrl: `https://klipy.com/static-memes/${encodeURIComponent(meme.slug)}`,
      },
    ];
  });

  if (!data.result || usable.length === 0) return undefined;
  return usable[Math.floor(Math.random() * usable.length)];
}

function klipyLocale(locale: string): string | undefined {
  const region = locale.split("-")[1];
  if (!region || !/^[A-Za-z]{2}$/.test(region)) return undefined;
  return region.toLowerCase();
}

function renditionUrl(file: KlipyMeme["file"]): string | undefined {
  if (!file) return undefined;

  const urls = [file.hd, file.md, file.sm, file.xs].flatMap((size) =>
    size ? [size.webp?.url, size.png?.url] : []
  );
  return urls.find((url) => typeof url === "string" && url.startsWith("https://"));
}

function safeKlipyError(error: unknown): Error {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    return new Error(
      status ? `KLIPY responded with status ${status}` : "KLIPY request failed"
    );
  }

  if (error instanceof Error) return new Error(error.message);
  return new Error("KLIPY request failed");
}

function createButtons(pageUrl: string) {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setLabel("View meme")
      .setStyle(ButtonStyle.Link)
      .setEmoji("🔗")
      .setURL(pageUrl)
  );
}

function createEmbed(picked: PickedMeme) {
  const title = picked.meme.title?.trim() || "Meme";

  return new EmbedBuilder()
    .setAuthor({ name: title.slice(0, 256), url: picked.pageUrl })
    .setImage(picked.imageUrl)
    .setFooter({ text: "Powered by KLIPY" })
    .setTimestamp()
    .setColor(process.env.XYTER_EMBED_COLOR_SUCCESS);
}
