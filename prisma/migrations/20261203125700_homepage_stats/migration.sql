CREATE TABLE "public"."homepage_stats" (
  "id" TEXT NOT NULL DEFAULT 'main',
  "activeParticipants" INTEGER,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "homepage_stats_pkey" PRIMARY KEY ("id")
);
