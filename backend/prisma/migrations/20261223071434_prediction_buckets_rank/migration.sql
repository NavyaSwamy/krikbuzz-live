-- AlterTable
ALTER TABLE "Prediction" ADD COLUMN     "predictedBucket" INTEGER;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "avatarUrl" TEXT;

-- CreateTable
CREATE TABLE "RankEntry" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "matchId" TEXT,
    "rank" INTEGER NOT NULL,
    "points" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RankEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RankEntry_matchId_rank_idx" ON "RankEntry"("matchId", "rank");

-- CreateIndex
CREATE UNIQUE INDEX "RankEntry_userId_matchId_key" ON "RankEntry"("userId", "matchId");

-- AddForeignKey
ALTER TABLE "RankEntry" ADD CONSTRAINT "RankEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RankEntry" ADD CONSTRAINT "RankEntry_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match"("id") ON DELETE CASCADE ON UPDATE CASCADE;
