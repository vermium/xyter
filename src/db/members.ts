import type { Db } from "./client";
import { guild, guildMember, user } from "./schema";

export async function ensureGuildMember(
  database: Db,
  guildId: string,
  userId: string,
) {
  const updatedAt = new Date();

  await database
    .insert(guild)
    .values({ id: guildId, updatedAt })
    .onConflictDoNothing({ target: guild.id });
  await database
    .insert(user)
    .values({ id: userId, updatedAt })
    .onConflictDoNothing({ target: user.id });
  await database
    .insert(guildMember)
    .values({ guildId, userId })
    .onConflictDoNothing({
      target: [guildMember.guildId, guildMember.userId],
    });
}
