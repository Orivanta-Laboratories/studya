CREATE TYPE "event_ignored_reason" AS ENUM('not_tracking_device');--> statement-breakpoint
ALTER TABLE "session_event" ADD COLUMN "ignored_reason" "event_ignored_reason";