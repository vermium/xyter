import { randomUUID } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { Guild, User } from "discord.js";
import { db } from "../db/client";
import { type Cooldown, cooldown } from "../db/schema";
import logger from "../utils/logger";

class CooldownManager {
  async setCooldown(
    cooldownItem: string,
    guild: Guild | null,
    user: User | null,
    expiresAt: Date,
  ): Promise<void> {
    const existingCooldown = await this.checkCooldown(
      cooldownItem,
      guild,
      user,
    );

    if (existingCooldown) {
      await db
        .update(cooldown)
        .set({ expiresAt, updatedAt: new Date() })
        .where(eq(cooldown.id, existingCooldown.id));
    } else {
      await db.insert(cooldown).values({
        id: randomUUID(),
        updatedAt: new Date(),
        cooldownItem,
        expiresAt,
        guildId: guild ? guild.id : null,
        userId: user ? user.id : null,
      });
    }

    if (guild && user) {
      logger.debug(
        { cooldownItem, guildId: guild.id, userId: user.id },
        "Set guild member cooldown",
      );
    } else if (guild) {
      logger.debug({ cooldownItem, guildId: guild.id }, "Set guild cooldown");
    } else if (user) {
      logger.debug({ cooldownItem, userId: user.id }, "Set user cooldown");
    }
  }

  async checkCooldown(
    cooldownItem: string,
    guild: Guild | null,
    user: User | null,
  ): Promise<Cooldown | null> {
    const start = Date.now();
    const rows = await db
      .select()
      .from(cooldown)
      .where(
        and(
          eq(cooldown.cooldownItem, cooldownItem),
          guild ? eq(cooldown.guildId, guild.id) : isNull(cooldown.guildId),
          user ? eq(cooldown.userId, user.id) : isNull(cooldown.userId),
        ),
      )
      .limit(1);
    const duration = Date.now() - start;

    if (guild && user) {
      logger.debug(
        { cooldownItem, guildId: guild.id, userId: user.id, duration },
        "Checked guild member cooldown",
      );
    } else if (guild) {
      logger.debug(
        { cooldownItem, guildId: guild.id, duration },
        "Checked guild cooldown",
      );
    } else if (user) {
      logger.debug(
        { cooldownItem, userId: user.id, duration },
        "Checked user cooldown",
      );
    }

    return rows[0] ?? null;
  }

  async checkCooldowns(
    cooldownItem: string,
    guild: Guild | null,
    user: User | null,
  ): Promise<{
    guildCooldown: Cooldown | null;
    userCooldown: Cooldown | null;
    guildMemberCooldown: Cooldown | null;
  }> {
    const guildCooldown = guild
      ? await this.checkCooldown(cooldownItem, guild, null)
      : null;
    const userCooldown = await this.checkCooldown(cooldownItem, null, user);
    const guildMemberCooldown = guild
      ? await this.checkCooldown(cooldownItem, guild, user)
      : null;

    return { guildCooldown, userCooldown, guildMemberCooldown };
  }
}

export default CooldownManager;
