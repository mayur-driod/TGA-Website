DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM "public"."event_registrations" AS registration
    JOIN "public"."users" AS user_record ON user_record."id" = registration."userId"
    GROUP BY registration."eventId", lower(user_record."email")
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Cannot migrate event registrations: duplicate case-insensitive emails exist for an event. Resolve duplicate registrations before retrying.';
  END IF;
END $$;

CREATE TYPE "public"."EventVisibility" AS ENUM ('PUBLIC', 'RVU_ONLY');
CREATE TYPE "public"."EventStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'CANCELLED', 'COMPLETED');

ALTER TYPE "public"."RegistrationStatus" ADD VALUE 'WAITLISTED';
ALTER TYPE "public"."RegistrationStatus" ADD VALUE 'CHECKED_IN';

ALTER TABLE "public"."events" RENAME COLUMN "date" TO "startAt";
ALTER TABLE "public"."events" RENAME COLUMN "endDate" TO "endAt";
ALTER TABLE "public"."events" RENAME COLUMN "location" TO "venue";
ALTER TABLE "public"."events" RENAME COLUMN "spotsTotal" TO "capacity";
ALTER TABLE "public"."events" RENAME COLUMN "imageUrl" TO "coverImageUrl";

ALTER TABLE "public"."events"
  ADD COLUMN "onlineUrl" TEXT,
  ADD COLUMN "visibility" "public"."EventVisibility" NOT NULL DEFAULT 'RVU_ONLY',
  ADD COLUMN "status" "public"."EventStatus" NOT NULL DEFAULT 'DRAFT',
  ADD COLUMN "registrationOpensAt" TIMESTAMP(3),
  ADD COLUMN "registrationClosesAt" TIMESTAMP(3),
  ADD COLUMN "confirmationMessage" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "waitlistEnabled" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "customQuestions" JSONB NOT NULL DEFAULT '[]'::jsonb;

UPDATE "public"."events"
SET
  "visibility" = CASE WHEN "requiresRvuEmail" THEN 'RVU_ONLY'::"public"."EventVisibility" ELSE 'PUBLIC'::"public"."EventVisibility" END,
  "status" = CASE
    WHEN "isPublished" AND ("isPast" OR "startAt" < CURRENT_TIMESTAMP) THEN 'COMPLETED'::"public"."EventStatus"
    WHEN "isPublished" THEN 'PUBLISHED'::"public"."EventStatus"
    ELSE 'DRAFT'::"public"."EventStatus"
  END;

ALTER TABLE "public"."events"
  ALTER COLUMN "venue" DROP NOT NULL,
  DROP COLUMN "timeLabel",
  DROP COLUMN "requiresRvuEmail",
  DROP COLUMN "requiresAuth",
  DROP COLUMN "isPublished",
  DROP COLUMN "isPast",
  DROP COLUMN "externalFormUrl";

CREATE INDEX "events_status_startAt_idx" ON "public"."events"("status", "startAt");

ALTER TABLE "public"."event_registrations"
  ADD COLUMN "name" TEXT,
  ADD COLUMN "email" TEXT,
  ADD COLUMN "phone" TEXT,
  ADD COLUMN "organization" TEXT,
  ADD COLUMN "source" TEXT,
  ADD COLUMN "answers" JSONB,
  ADD COLUMN "ticketToken" TEXT,
  ADD COLUMN "cancellationToken" TEXT,
  ADD COLUMN "checkedInAt" TIMESTAMP(3);

UPDATE "public"."event_registrations" AS registration
SET
  "name" = COALESCE(NULLIF(user_record."name", ''), user_record."email"),
  "email" = lower(user_record."email"),
  "ticketToken" = substr(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 1, 48),
  "cancellationToken" = substr(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 1, 48)
FROM "public"."users" AS user_record
WHERE registration."userId" = user_record."id";

ALTER TABLE "public"."event_registrations"
  ALTER COLUMN "userId" DROP NOT NULL,
  ALTER COLUMN "name" SET NOT NULL,
  ALTER COLUMN "email" SET NOT NULL,
  ALTER COLUMN "ticketToken" SET NOT NULL,
  ALTER COLUMN "cancellationToken" SET NOT NULL;

ALTER TABLE "public"."event_registrations"
  DROP CONSTRAINT "event_registrations_userId_fkey",
  ADD CONSTRAINT "event_registrations_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

DROP INDEX "public"."event_registrations_userId_eventId_key";
CREATE UNIQUE INDEX "event_registrations_eventId_email_key" ON "public"."event_registrations"("eventId", "email");
CREATE UNIQUE INDEX "event_registrations_ticketToken_key" ON "public"."event_registrations"("ticketToken");
CREATE UNIQUE INDEX "event_registrations_cancellationToken_key" ON "public"."event_registrations"("cancellationToken");
CREATE INDEX "event_registrations_eventId_status_createdAt_idx" ON "public"."event_registrations"("eventId", "status", "createdAt");

CREATE TABLE "public"."event_audit_logs" (
  "id" TEXT NOT NULL,
  "eventId" TEXT NOT NULL,
  "actorId" TEXT,
  "action" TEXT NOT NULL,
  "details" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "event_audit_logs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "event_audit_logs_eventId_createdAt_idx" ON "public"."event_audit_logs"("eventId", "createdAt");

ALTER TABLE "public"."event_audit_logs"
  ADD CONSTRAINT "event_audit_logs_eventId_fkey"
    FOREIGN KEY ("eventId") REFERENCES "public"."events"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "event_audit_logs_actorId_fkey"
    FOREIGN KEY ("actorId") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
