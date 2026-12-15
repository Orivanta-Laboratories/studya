ALTER TYPE "session_event_kind" ADD VALUE 'extended';--> statement-breakpoint
ALTER TYPE "session_event_kind" ADD VALUE 'transferred';--> statement-breakpoint
ALTER TABLE "study_session" DROP CONSTRAINT "study_session_planned_ck";--> statement-breakpoint
ALTER TABLE "session_event" ADD COLUMN "device_id" text NOT NULL;--> statement-breakpoint
ALTER TABLE "study_session" ADD COLUMN "extended_minutes" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "study_session" ADD COLUMN "device_id" text NOT NULL;--> statement-breakpoint
ALTER TABLE "study_session" ALTER COLUMN "planned_minutes" SET NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "study_session_one_active_uq" ON "study_session" ("user_id") WHERE "status" = 'active';--> statement-breakpoint
ALTER TABLE "study_session" ADD CONSTRAINT "study_session_length_ck" CHECK ("planned_minutes" > 0 and "extended_minutes" between 0 and 30 and "planned_minutes" + "extended_minutes" <= 240);