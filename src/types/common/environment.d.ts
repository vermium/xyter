import { ColorResolvable, Snowflake } from "discord.js";

declare global {
  namespace NodeJS {
    interface ProcessEnv {
      XYTER_DISCORD_TOKEN: string;
      XYTER_DISCORD_CLIENT_ID: Snowflake;
      XYTER_DISCORD_GUILD_ID: Snowflake;
      XYTER_DEVELOPMENT_MODE: string;
      XYTER_EMBED_COLOR_SUCCESS: ColorResolvable;
      XYTER_EMBED_COLOR_WAIT: ColorResolvable;
      XYTER_EMBED_COLOR_ERROR: ColorResolvable;
      XYTER_EMBED_FOOTER_TEXT: string;
      XYTER_EMBED_FOOTER_ICON: string;
      XYTER_LOG_LEVEL: string;
      XYTER_VERSION?: string;
      XYTER_REPUTATION_TIMEOUT: string;
      XYTER_BOT_HOSTER_NAME: string;
      XYTER_BOT_HOSTER_URL: string;
      XYTER_KLIPY_API_KEY: string;
    }
  }
}

export {};
