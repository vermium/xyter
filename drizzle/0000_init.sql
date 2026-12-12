-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";
--> statement-breakpoint
-- CreateTable
CREATE TABLE "Guild" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL
);
--> statement-breakpoint
-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL
);
--> statement-breakpoint
-- CreateTable
CREATE TABLE "GuildMember" (
    "guildId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
--> statement-breakpoint
-- CreateTable
CREATE TABLE "GuildMemberCredit" (
    "guildId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "balance" INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
-- CreateTable
CREATE TABLE "UserReputation" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "negative" INTEGER NOT NULL DEFAULT 0,
    "positive" INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
-- CreateTable
CREATE TABLE "GuildSettings" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "guildCreditsSettingsId" TEXT,
    "guildQuotesSettingsId" TEXT
);
--> statement-breakpoint
-- CreateTable
CREATE TABLE "GuildCreditsSettings" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "workBonusChance" INTEGER NOT NULL DEFAULT 30,
    "workPenaltyChance" INTEGER NOT NULL DEFAULT 10,
    "dailyBonusAmount" INTEGER NOT NULL DEFAULT 25,
    "weeklyBonusAmount" INTEGER NOT NULL DEFAULT 50,
    "monthlyBonusAmount" INTEGER NOT NULL DEFAULT 150
);
--> statement-breakpoint
-- CreateTable
CREATE TABLE "GuildQuotesSettings" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "status" BOOLEAN NOT NULL DEFAULT false,
    "quoteChannelId" TEXT NOT NULL
);
--> statement-breakpoint
-- CreateTable
CREATE TABLE "Quotes" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,
    "guildId" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "posterUserId" TEXT NOT NULL,
    CONSTRAINT "Quotes_pkey" PRIMARY KEY ("id")
);
--> statement-breakpoint
-- CreateTable
CREATE TABLE "Cooldown" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "cooldownItem" TEXT NOT NULL,
    "guildId" TEXT,
    "userId" TEXT,
    CONSTRAINT "Cooldown_pkey" PRIMARY KEY ("id")
);
--> statement-breakpoint
-- CreateIndex
CREATE UNIQUE INDEX "Guild_id_key" ON "Guild"("id");
--> statement-breakpoint
-- CreateIndex
CREATE UNIQUE INDEX "User_id_key" ON "User"("id");
--> statement-breakpoint
-- CreateIndex
CREATE UNIQUE INDEX "GuildMember_guildId_userId_key" ON "GuildMember"("guildId", "userId");
--> statement-breakpoint
-- CreateIndex
CREATE INDEX "GuildMemberCredit_guildId_idx" ON "GuildMemberCredit"("guildId");
--> statement-breakpoint
-- CreateIndex
CREATE INDEX "GuildMemberCredit_userId_idx" ON "GuildMemberCredit"("userId");
--> statement-breakpoint
-- CreateIndex
CREATE INDEX "GuildMemberCredit_guildId_userId_idx" ON "GuildMemberCredit"("guildId", "userId");
--> statement-breakpoint
-- CreateIndex
CREATE UNIQUE INDEX "GuildMemberCredit_guildId_userId_key" ON "GuildMemberCredit"("guildId", "userId");
--> statement-breakpoint
-- CreateIndex
CREATE UNIQUE INDEX "UserReputation_id_key" ON "UserReputation"("id");
--> statement-breakpoint
-- CreateIndex
CREATE UNIQUE INDEX "GuildSettings_id_key" ON "GuildSettings"("id");
--> statement-breakpoint
-- CreateIndex
CREATE UNIQUE INDEX "GuildCreditsSettings_id_key" ON "GuildCreditsSettings"("id");
--> statement-breakpoint
-- CreateIndex
CREATE UNIQUE INDEX "GuildQuotesSettings_id_key" ON "GuildQuotesSettings"("id");
--> statement-breakpoint
-- CreateIndex
CREATE INDEX "cooldownItem_guildId_idx" ON "Cooldown"("cooldownItem", "guildId");
--> statement-breakpoint
-- CreateIndex
CREATE INDEX "cooldownItem_userId_idx" ON "Cooldown"("cooldownItem", "userId");
--> statement-breakpoint
-- CreateIndex
CREATE INDEX "cooldownItem_guildId_userId_idx" ON "Cooldown"("cooldownItem", "guildId", "userId");
--> statement-breakpoint
-- AddForeignKey
ALTER TABLE "GuildMember" ADD CONSTRAINT "GuildMember_guildId_fkey" FOREIGN KEY ("guildId") REFERENCES "Guild"("id") ON DELETE CASCADE ON UPDATE CASCADE;
--> statement-breakpoint
-- AddForeignKey
ALTER TABLE "GuildMember" ADD CONSTRAINT "GuildMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
--> statement-breakpoint
-- AddForeignKey
ALTER TABLE "GuildMemberCredit" ADD CONSTRAINT "GuildMemberCredit_guildId_userId_fkey" FOREIGN KEY ("guildId", "userId") REFERENCES "GuildMember"("guildId", "userId") ON DELETE CASCADE ON UPDATE CASCADE;
--> statement-breakpoint
-- AddForeignKey
ALTER TABLE "UserReputation" ADD CONSTRAINT "UserReputation_id_fkey" FOREIGN KEY ("id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
--> statement-breakpoint
-- AddForeignKey
ALTER TABLE "GuildSettings" ADD CONSTRAINT "GuildSettings_id_fkey" FOREIGN KEY ("id") REFERENCES "Guild"("id") ON DELETE CASCADE ON UPDATE CASCADE;
--> statement-breakpoint
-- AddForeignKey
ALTER TABLE "GuildSettings" ADD CONSTRAINT "GuildSettings_guildCreditsSettingsId_fkey" FOREIGN KEY ("guildCreditsSettingsId") REFERENCES "GuildCreditsSettings"("id") ON DELETE CASCADE ON UPDATE CASCADE;
--> statement-breakpoint
-- AddForeignKey
ALTER TABLE "GuildSettings" ADD CONSTRAINT "GuildSettings_guildQuotesSettingsId_fkey" FOREIGN KEY ("guildQuotesSettingsId") REFERENCES "GuildQuotesSettings"("id") ON DELETE SET NULL ON UPDATE CASCADE;
--> statement-breakpoint
-- AddForeignKey
ALTER TABLE "GuildCreditsSettings" ADD CONSTRAINT "GuildCreditsSettings_id_fkey" FOREIGN KEY ("id") REFERENCES "Guild"("id") ON DELETE CASCADE ON UPDATE CASCADE;
--> statement-breakpoint
-- AddForeignKey
ALTER TABLE "GuildQuotesSettings" ADD CONSTRAINT "GuildQuotesSettings_id_fkey" FOREIGN KEY ("id") REFERENCES "Guild"("id") ON DELETE CASCADE ON UPDATE CASCADE;
--> statement-breakpoint
-- AddForeignKey
ALTER TABLE "Quotes" ADD CONSTRAINT "Quotes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
--> statement-breakpoint
-- AddForeignKey
ALTER TABLE "Quotes" ADD CONSTRAINT "Quotes_guildId_fkey" FOREIGN KEY ("guildId") REFERENCES "Guild"("id") ON DELETE CASCADE ON UPDATE CASCADE;
--> statement-breakpoint
-- AddForeignKey
ALTER TABLE "Quotes" ADD CONSTRAINT "Quotes_posterUserId_fkey" FOREIGN KEY ("posterUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
--> statement-breakpoint
-- AddForeignKey
ALTER TABLE "Cooldown" ADD CONSTRAINT "Cooldown_guildId_fkey" FOREIGN KEY ("guildId") REFERENCES "Guild"("id") ON DELETE CASCADE ON UPDATE CASCADE;
--> statement-breakpoint
-- AddForeignKey
ALTER TABLE "Cooldown" ADD CONSTRAINT "Cooldown_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
--> statement-breakpoint
-- AddForeignKey
ALTER TABLE "Cooldown" ADD CONSTRAINT "Cooldown_guildId_userId_fkey" FOREIGN KEY ("guildId", "userId") REFERENCES "GuildMember"("guildId", "userId") ON DELETE CASCADE ON UPDATE CASCADE;
