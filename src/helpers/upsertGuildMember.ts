import { Guild, User } from "discord.js";
import { db } from "../db/client";
import { ensureGuildMember } from "../db/members";

export default async (guild: Guild, user: User) => {
  return ensureGuildMember(db, guild.id, user.id);
};
