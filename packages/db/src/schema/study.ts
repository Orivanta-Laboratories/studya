import { defineRelationsPart, sql } from "drizzle-orm";
import {
	check,
	date,
	index,
	integer,
	jsonb,
	pgEnum,
	pgTable,
	primaryKey,
	text,
	timestamp,
	uniqueIndex,
	uuid,
} from "drizzle-orm/pg-core";

import { user } from "./auth";

export const SESSION_LIMITS = {
	maxMinutes: 240,
	maxExtensionMinutes: 30,
} as const;

export const ONE_ACTIVE_SESSION_INDEX = "study_session_one_active_uq";

export const sessionType = pgEnum("session_type", [
	"sprint",
	"deep_work",
	"marathon",
	"exam_cram",
	"recall",
	"group_room",
]);

export const lockMode = pgEnum("lock_mode", ["deep_lock", "flow"]);

export const sessionStatus = pgEnum("session_status", [
	"active",
	"completed",
	"ended_early",
	"discarded",
]);

export const eventIgnoredReason = pgEnum("event_ignored_reason", [
	"not_tracking_device",
]);

export const sessionEventKind = pgEnum("session_event_kind", [
	"pause",
	"resume",
	"break_start",
	"break_end",
	"pages_logged",
	"blocked_app_opened",
	"emergency_unlock",
	"interrupted",
	"extended",
	"transferred",
]);

export const subject = pgTable(
	"subject",
	{
		id: uuid("id").primaryKey(),
		name: text("name").notNull(),
		ownerId: text("owner_id").references(() => user.id, {
			onDelete: "cascade",
		}),
		createdAt: timestamp("created_at", { withTimezone: true })
			.defaultNow()
			.notNull(),
	},
	(table) => [
		uniqueIndex("subject_shared_name_uq")
			.on(sql`lower(${table.name})`)
			.where(sql`${table.ownerId} is null`),
		uniqueIndex("subject_owner_name_uq")
			.on(table.ownerId, sql`lower(${table.name})`)
			.where(sql`${table.ownerId} is not null`),
	],
);

export const studySession = pgTable(
	"study_session",
	{
		id: uuid("id").primaryKey(),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		subjectId: uuid("subject_id")
			.notNull()
			.references(() => subject.id),
		type: sessionType("type").notNull(),
		mode: lockMode("mode").notNull(),
		status: sessionStatus("status").default("active").notNull(),
		plannedMinutes: integer("planned_minutes").notNull(),
		extendedMinutes: integer("extended_minutes").default(0).notNull(),
		deviceId: text("device_id").notNull(),
		startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
		endedAt: timestamp("ended_at", { withTimezone: true }),
		timezone: text("timezone").notNull(),
		studiedSeconds: integer("studied_seconds").default(0).notNull(),
		pages: integer("pages").default(0).notNull(),
		createdAt: timestamp("created_at", { withTimezone: true })
			.defaultNow()
			.notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.defaultNow()
			.$onUpdate(() => new Date())
			.notNull(),
	},
	(table) => [
		index("study_session_user_started_idx").on(table.userId, table.startedAt),
		index("study_session_subject_idx").on(table.subjectId),
		uniqueIndex(ONE_ACTIVE_SESSION_INDEX)
			.on(table.userId)
			.where(sql`${table.status} = 'active'`),
		check(
			"study_session_length_ck",
			sql`${table.plannedMinutes} > 0 and ${table.extendedMinutes} between 0 and ${sql.raw(String(SESSION_LIMITS.maxExtensionMinutes))} and ${table.plannedMinutes} + ${table.extendedMinutes} <= ${sql.raw(String(SESSION_LIMITS.maxMinutes))}`,
		),
		check(
			"study_session_totals_ck",
			sql`${table.studiedSeconds} >= 0 and ${table.pages} >= 0`,
		),
		check("study_session_end_ck", sql`${table.endedAt} >= ${table.startedAt}`),
		check(
			"study_session_active_ck",
			sql`(${table.status} = 'active') = (${table.endedAt} is null)`,
		),
	],
);

export const sessionEvent = pgTable(
	"session_event",
	{
		id: uuid("id").primaryKey(),
		sessionId: uuid("session_id")
			.notNull()
			.references(() => studySession.id, { onDelete: "cascade" }),
		kind: sessionEventKind("kind").notNull(),
		deviceId: text("device_id").notNull(),
		occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(),
		receivedAt: timestamp("received_at", { withTimezone: true })
			.defaultNow()
			.notNull(),
		ignoredReason: eventIgnoredReason("ignored_reason"),
		data: jsonb("data").$type<Record<string, unknown>>().default({}).notNull(),
	},
	(table) => [
		index("session_event_session_occurred_idx").on(
			table.sessionId,
			table.occurredAt,
		),
	],
);

export const dailyStat = pgTable(
	"daily_stat",
	{
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		localDate: date("local_date").notNull(),
		studiedSeconds: integer("studied_seconds").default(0).notNull(),
		deepLockSeconds: integer("deep_lock_seconds").default(0).notNull(),
		pages: integer("pages").default(0).notNull(),
		sessions: integer("sessions").default(0).notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.defaultNow()
			.$onUpdate(() => new Date())
			.notNull(),
	},
	(table) => [primaryKey({ columns: [table.userId, table.localDate] })],
);

export const streak = pgTable(
	"streak",
	{
		userId: text("user_id")
			.primaryKey()
			.references(() => user.id, { onDelete: "cascade" }),
		current: integer("current").default(0).notNull(),
		longest: integer("longest").default(0).notNull(),
		lastCountedDate: date("last_counted_date"),
		freezesLeft: integer("freezes_left").default(0).notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.defaultNow()
			.$onUpdate(() => new Date())
			.notNull(),
	},
	(table) => [
		check(
			"streak_counts_ck",
			sql`${table.current} >= 0 and ${table.longest} >= ${table.current} and ${table.freezesLeft} >= 0`,
		),
	],
);

export const studyRelations = defineRelationsPart(
	{ user, subject, studySession, sessionEvent },
	(r) => ({
		subject: {
			sessions: r.many.studySession({
				from: r.subject.id,
				to: r.studySession.subjectId,
			}),
		},
		studySession: {
			user: r.one.user({ from: r.studySession.userId, to: r.user.id }),
			subject: r.one.subject({
				from: r.studySession.subjectId,
				to: r.subject.id,
			}),
			events: r.many.sessionEvent({
				from: r.studySession.id,
				to: r.sessionEvent.sessionId,
			}),
		},
		sessionEvent: {
			session: r.one.studySession({
				from: r.sessionEvent.sessionId,
				to: r.studySession.id,
			}),
		},
	}),
);
