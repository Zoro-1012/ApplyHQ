-- Adds import provenance and an interview date to Application.
-- Purely additive: existing rows keep their data and get NULL for the new
-- columns. SQLite treats NULLs as distinct in a unique index, so every
-- manually added application can coexist under the new unique constraint.

-- AlterTable
ALTER TABLE "Application" ADD COLUMN "interviewAt" DATETIME;
ALTER TABLE "Application" ADD COLUMN "sourceEmailId" TEXT;
ALTER TABLE "Application" ADD COLUMN "sourceProvider" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Application_userId_sourceEmailId_key" ON "Application"("userId", "sourceEmailId");

-- CreateIndex
CREATE INDEX "Application_userId_appliedAt_idx" ON "Application"("userId", "appliedAt");

-- CreateIndex
CREATE INDEX "Application_userId_deadline_idx" ON "Application"("userId", "deadline");
