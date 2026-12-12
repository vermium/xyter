import {
  boolean,
  foreignKey,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

const timestampColumn = (name: string) =>
  timestamp(name, { precision: 3, mode: "date" });

export const guild = pgTable(
  "Guild",
  {
    id: text("id").notNull(),
    createdAt: timestampColumn("createdAt").notNull().defaultNow(),
    updatedAt: timestampColumn("updatedAt").notNull(),
  },
  (table) => [uniqueIndex("Guild_id_key").on(table.id)],
);

export const user = pgTable(
  "User",
  {
    id: text("id").notNull(),
    createdAt: timestampColumn("createdAt").notNull().defaultNow(),
    updatedAt: timestampColumn("updatedAt").notNull(),
  },
  (table) => [uniqueIndex("User_id_key").on(table.id)],
);

export const guildMember = pgTable(
  "GuildMember",
  {
    guildId: text("guildId").notNull(),
    userId: text("userId").notNull(),
    createdAt: timestampColumn("createdAt").notNull().defaultNow(),
    updatedAt: timestampColumn("updatedAt").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("GuildMember_guildId_userId_key").on(
      table.guildId,
      table.userId,
    ),
    foreignKey({
      name: "GuildMember_guildId_fkey",
      columns: [table.guildId],
      foreignColumns: [guild.id],
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
    foreignKey({
      name: "GuildMember_userId_fkey",
      columns: [table.userId],
      foreignColumns: [user.id],
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
  ],
);

export const guildMemberCredit = pgTable(
  "GuildMemberCredit",
  {
    guildId: text("guildId").notNull(),
    userId: text("userId").notNull(),
    createdAt: timestampColumn("createdAt").notNull().defaultNow(),
    updatedAt: timestampColumn("updatedAt").notNull().defaultNow(),
    balance: integer("balance").notNull().default(0),
  },
  (table) => [
    index("GuildMemberCredit_guildId_idx").on(table.guildId),
    index("GuildMemberCredit_userId_idx").on(table.userId),
    index("GuildMemberCredit_guildId_userId_idx").on(
      table.guildId,
      table.userId,
    ),
    uniqueIndex("GuildMemberCredit_guildId_userId_key").on(
      table.guildId,
      table.userId,
    ),
    foreignKey({
      name: "GuildMemberCredit_guildId_userId_fkey",
      columns: [table.guildId, table.userId],
      foreignColumns: [guildMember.guildId, guildMember.userId],
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
  ],
);

export const userReputation = pgTable(
  "UserReputation",
  {
    id: text("id").notNull(),
    createdAt: timestampColumn("createdAt").notNull().defaultNow(),
    updatedAt: timestampColumn("updatedAt").notNull(),
    negative: integer("negative").notNull().default(0),
    positive: integer("positive").notNull().default(0),
  },
  (table) => [
    uniqueIndex("UserReputation_id_key").on(table.id),
    foreignKey({
      name: "UserReputation_id_fkey",
      columns: [table.id],
      foreignColumns: [user.id],
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
  ],
);

export const guildCreditsSettings = pgTable(
  "GuildCreditsSettings",
  {
    id: text("id").notNull(),
    createdAt: timestampColumn("createdAt").notNull().defaultNow(),
    updatedAt: timestampColumn("updatedAt").notNull(),
    workBonusChance: integer("workBonusChance").notNull().default(30),
    workPenaltyChance: integer("workPenaltyChance").notNull().default(10),
    dailyBonusAmount: integer("dailyBonusAmount").notNull().default(25),
    weeklyBonusAmount: integer("weeklyBonusAmount").notNull().default(50),
    monthlyBonusAmount: integer("monthlyBonusAmount").notNull().default(150),
  },
  (table) => [
    uniqueIndex("GuildCreditsSettings_id_key").on(table.id),
    foreignKey({
      name: "GuildCreditsSettings_id_fkey",
      columns: [table.id],
      foreignColumns: [guild.id],
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
  ],
);

export const guildQuotesSettings = pgTable(
  "GuildQuotesSettings",
  {
    id: text("id").notNull(),
    createdAt: timestampColumn("createdAt").notNull().defaultNow(),
    updatedAt: timestampColumn("updatedAt").notNull(),
    status: boolean("status").notNull().default(false),
    quoteChannelId: text("quoteChannelId").notNull(),
  },
  (table) => [
    uniqueIndex("GuildQuotesSettings_id_key").on(table.id),
    foreignKey({
      name: "GuildQuotesSettings_id_fkey",
      columns: [table.id],
      foreignColumns: [guild.id],
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
  ],
);

export const guildSettings = pgTable(
  "GuildSettings",
  {
    id: text("id").notNull(),
    createdAt: timestampColumn("createdAt").notNull().defaultNow(),
    updatedAt: timestampColumn("updatedAt").notNull(),
    guildCreditsSettingsId: text("guildCreditsSettingsId"),
    guildQuotesSettingsId: text("guildQuotesSettingsId"),
  },
  (table) => [
    uniqueIndex("GuildSettings_id_key").on(table.id),
    foreignKey({
      name: "GuildSettings_id_fkey",
      columns: [table.id],
      foreignColumns: [guild.id],
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
    foreignKey({
      name: "GuildSettings_guildCreditsSettingsId_fkey",
      columns: [table.guildCreditsSettingsId],
      foreignColumns: [guildCreditsSettings.id],
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
    foreignKey({
      name: "GuildSettings_guildQuotesSettingsId_fkey",
      columns: [table.guildQuotesSettingsId],
      foreignColumns: [guildQuotesSettings.id],
    })
      .onDelete("set null")
      .onUpdate("cascade"),
  ],
);

export const quotes = pgTable(
  "Quotes",
  {
    id: text("id").notNull(),
    createdAt: timestampColumn("createdAt").notNull().defaultNow(),
    updatedAt: timestampColumn("updatedAt").notNull(),
    userId: text("userId").notNull(),
    guildId: text("guildId").notNull(),
    message: text("message").notNull(),
    posterUserId: text("posterUserId").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id], name: "Quotes_pkey" }),
    foreignKey({
      name: "Quotes_userId_fkey",
      columns: [table.userId],
      foreignColumns: [user.id],
    })
      .onDelete("restrict")
      .onUpdate("cascade"),
    foreignKey({
      name: "Quotes_guildId_fkey",
      columns: [table.guildId],
      foreignColumns: [guild.id],
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
    foreignKey({
      name: "Quotes_posterUserId_fkey",
      columns: [table.posterUserId],
      foreignColumns: [user.id],
    })
      .onDelete("restrict")
      .onUpdate("cascade"),
  ],
);

export const cooldown = pgTable(
  "Cooldown",
  {
    id: text("id").notNull(),
    createdAt: timestampColumn("createdAt").notNull().defaultNow(),
    updatedAt: timestampColumn("updatedAt").notNull(),
    expiresAt: timestampColumn("expiresAt").notNull(),
    cooldownItem: text("cooldownItem").notNull(),
    guildId: text("guildId"),
    userId: text("userId"),
  },
  (table) => [
    primaryKey({ columns: [table.id], name: "Cooldown_pkey" }),
    index("cooldownItem_guildId_idx").on(table.cooldownItem, table.guildId),
    index("cooldownItem_userId_idx").on(table.cooldownItem, table.userId),
    index("cooldownItem_guildId_userId_idx").on(
      table.cooldownItem,
      table.guildId,
      table.userId,
    ),
    foreignKey({
      name: "Cooldown_guildId_fkey",
      columns: [table.guildId],
      foreignColumns: [guild.id],
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
    foreignKey({
      name: "Cooldown_userId_fkey",
      columns: [table.userId],
      foreignColumns: [user.id],
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
    foreignKey({
      name: "Cooldown_guildId_userId_fkey",
      columns: [table.guildId, table.userId],
      foreignColumns: [guildMember.guildId, guildMember.userId],
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
  ],
);

export type GuildMemberCredit = typeof guildMemberCredit.$inferSelect;
export type Cooldown = typeof cooldown.$inferSelect;
export type UserReputation = typeof userReputation.$inferSelect;
