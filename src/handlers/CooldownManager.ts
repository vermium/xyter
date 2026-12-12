import { Cooldown } from "../generated/prisma/client";
import { Guild, User } from "discord.js";
import logger from "../utils/logger";
import prisma from "./prisma";

class CooldownManager {
  async setCooldown(
    cooldownItem: string,
    guild: Guild | null,
    user: User | null,
    expiresAt: Date,
  ): Promise<void> {
    const data = {
      cooldownItem,
      expiresAt,
      guild: guild ? { connect: { id: guild.id } } : undefined,
      user: user ? { connect: { id: user.id } } : undefined,
    };

    const existingCooldown = await this.checkCooldown(
      cooldownItem,
      guild,
      user,
    );

    if (existingCooldown) {
      await prisma.cooldown.update({
        where: {
          id: existingCooldown.id,
        },
        data: {
          expiresAt,
        },
      });
    } else {
      await prisma.cooldown.create({ data });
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
    const where = {
      cooldownItem,
      guild: guild ? { id: guild.id } : null,
      user: user ? { id: user.id } : null,
    };
    const cooldown = await prisma.cooldown.findFirst({ where });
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

    return cooldown;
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
