CREATE TYPE "lock_mode" AS ENUM('deep_lock', 'flow');--> statement-breakpoint
CREATE TYPE "session_event_kind" AS ENUM('pause', 'resume', 'break_start', 'break_end', 'pages_logged', 'blocked_app_opened', 'emergency_unlock', 'interrupted');--> statement-breakpoint
CREATE TYPE "session_status" AS ENUM('active', 'completed', 'ended_early', 'discarded');--> statement-breakpoint
CREATE TYPE "session_type" AS ENUM('sprint', 'deep_work', 'marathon', 'exam_cram', 'recall', 'group_room');--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL UNIQUE,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY,
	"name" text NOT NULL,
	"email" text NOT NULL UNIQUE,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"username" text UNIQUE,
	"display_username" text,
	"timezone" text DEFAULT 'UTC' NOT NULL,
	"is_private" boolean DEFAULT false NOT NULL,
	"metadata" jsonb
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "daily_stat" (
	"user_id" text,
	"local_date" date,
	"studied_seconds" integer DEFAULT 0 NOT NULL,
	"deep_lock_seconds" integer DEFAULT 0 NOT NULL,
	"pages" integer DEFAULT 0 NOT NULL,
	"sessions" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "daily_stat_pkey" PRIMARY KEY("user_id","local_date")
);
--> statement-breakpoint
CREATE TABLE "session_event" (
	"id" uuid PRIMARY KEY,
	"session_id" uuid NOT NULL,
	"kind" "session_event_kind" NOT NULL,
	"occurred_at" timestamp with time zone NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	"data" jsonb DEFAULT '{}' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "streak" (
	"user_id" text PRIMARY KEY,
	"current" integer DEFAULT 0 NOT NULL,
	"longest" integer DEFAULT 0 NOT NULL,
	"last_counted_date" date,
	"freezes_left" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "streak_counts_ck" CHECK ("current" >= 0 and "longest" >= "current" and "freezes_left" >= 0)
);
--> statement-breakpoint
CREATE TABLE "study_session" (
	"id" uuid PRIMARY KEY,
	"user_id" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"type" "session_type" NOT NULL,
	"mode" "lock_mode" NOT NULL,
	"status" "session_status" DEFAULT 'active'::"session_status" NOT NULL,
	"planned_minutes" integer,
	"started_at" timestamp with time zone NOT NULL,
	"ended_at" timestamp with time zone,
	"timezone" text NOT NULL,
	"studied_seconds" integer DEFAULT 0 NOT NULL,
	"pages" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "study_session_planned_ck" CHECK ("planned_minutes" > 0),
	CONSTRAINT "study_session_totals_ck" CHECK ("studied_seconds" >= 0 and "pages" >= 0),
	CONSTRAINT "study_session_end_ck" CHECK ("ended_at" >= "started_at"),
	CONSTRAINT "study_session_active_ck" CHECK (("status" = 'active') = ("ended_at" is null))
);
--> statement-breakpoint
CREATE TABLE "subject" (
	"id" uuid PRIMARY KEY,
	"name" text NOT NULL,
	"owner_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "account_userId_idx" ON "account" ("user_id");--> statement-breakpoint
CREATE INDEX "session_userId_idx" ON "session" ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" ("identifier");--> statement-breakpoint
CREATE INDEX "session_event_session_occurred_idx" ON "session_event" ("session_id","occurred_at");--> statement-breakpoint
CREATE INDEX "study_session_user_started_idx" ON "study_session" ("user_id","started_at");--> statement-breakpoint
CREATE INDEX "study_session_subject_idx" ON "study_session" ("subject_id");--> statement-breakpoint
CREATE UNIQUE INDEX "subject_shared_name_uq" ON "subject" (lower("name")) WHERE "owner_id" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "subject_owner_name_uq" ON "subject" ("owner_id",lower("name")) WHERE "owner_id" is not null;--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "daily_stat" ADD CONSTRAINT "daily_stat_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "session_event" ADD CONSTRAINT "session_event_session_id_study_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "study_session"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "streak" ADD CONSTRAINT "streak_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "study_session" ADD CONSTRAINT "study_session_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "study_session" ADD CONSTRAINT "study_session_subject_id_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subject"("id");--> statement-breakpoint
ALTER TABLE "subject" ADD CONSTRAINT "subject_owner_id_user_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "user"("id") ON DELETE CASCADE;