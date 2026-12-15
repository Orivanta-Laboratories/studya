import type { Database } from "@studya/db";
import { isUniqueViolation } from "@studya/db/errors";
import {
	dailyStat,
	ONE_ACTIVE_SESSION_INDEX,
	SESSION_LIMITS,
	sessionEvent,
	streak,
	studySession,
	subject,
} from "@studya/db/schema/study";
import { and, eq, gte, inArray, isNull, lt, or } from "drizzle-orm";

import { addDays, isValidTimezone, localDate, startOfUtcDay } from "../time";
import { SessionError } from "./errors";
import {
	type ClientEvent,
	type SessionEvent,
	sessionEventSchema,
} from "./events";
import {
	COUNTED_STATUSES,
	checkEvents,
	computeStreak,
	computeTotals,
	type FinishedStatus,
	isInFuture,
	type LockMode,
	SESSION_RULES,
	type StreakSession,
	splitByTrackingDevice,
} from "./rules";

type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];
type Db = Database | Tx;
export type StudySession = typeof studySession.$inferSelect;

async function lockOwnSession(
	tx: Tx,
	userId: string,
	sessionId: string,
): Promise<StudySession> {
	const [row] = await tx
		.select()
		.from(studySession)
		.where(and(eq(studySession.id, sessionId), eq(studySession.userId, userId)))
		.limit(1)
		.for("update");
	if (!row) throw new SessionError("SESSION_NOT_FOUND");
	return row;
}

function assertActive(session: StudySession) {
	if (session.status !== "active") throw new SessionError("SESSION_FINISHED");
}

function assertTrackingDevice(session: StudySession, deviceId: string) {
	if (session.deviceId !== deviceId)
		throw new SessionError("NOT_TRACKING_DEVICE");
}

async function updateSession(
	tx: Tx,
	sessionId: string,
	changes: Partial<StudySession>,
) {
	const [row] = await tx
		.update(studySession)
		.set(changes)
		.where(eq(studySession.id, sessionId))
		.returning();
	if (!row) throw new SessionError("SESSION_NOT_FOUND");
	return row;
}

export async function getActiveSession(
	db: Db,
	userId: string,
): Promise<StudySession | null> {
	const [row] = await db
		.select()
		.from(studySession)
		.where(
			and(eq(studySession.userId, userId), eq(studySession.status, "active")),
		)
		.limit(1);
	return row ?? null;
}

export type StartInput = {
	id: string;
	subjectId: string;
	type: StudySession["type"];
	mode: LockMode;
	plannedMinutes: number;
	deviceId: string;
	timezone: string;
	startedAt: Date;
};

async function getSessionById(
	db: Db,
	userId: string,
	id: string,
): Promise<StudySession | null> {
	const [row] = await db
		.select()
		.from(studySession)
		.where(eq(studySession.id, id))
		.limit(1);
	if (!row) return null;
	if (row.userId !== userId) throw new SessionError("SESSION_ID_TAKEN");
	return row;
}

async function activeSessionConflict(
	db: Db,
	userId: string,
): Promise<SessionError> {
	const active = await getActiveSession(db, userId);
	return active
		? new SessionError("SESSION_ALREADY_ACTIVE", {
				sessionId: active.id,
				deviceId: active.deviceId,
			})
		: new SessionError("SESSION_FINISHED");
}

export async function startSession(
	db: Database,
	userId: string,
	input: StartInput,
	now: Date,
): Promise<StudySession> {
	if (isInFuture(input.startedAt, now))
		throw new SessionError("START_IN_FUTURE");
	if (input.plannedMinutes > SESSION_LIMITS.maxMinutes) {
		throw new SessionError("SESSION_TOO_LONG");
	}
	if (!isValidTimezone(input.timezone))
		throw new SessionError("INVALID_TIMEZONE");

	const existing = await getSessionById(db, userId, input.id);
	if (existing) return existing;

	const [ownSubject] = await db
		.select({ id: subject.id })
		.from(subject)
		.where(
			and(
				eq(subject.id, input.subjectId),
				or(isNull(subject.ownerId), eq(subject.ownerId, userId)),
			),
		)
		.limit(1);
	if (!ownSubject) throw new SessionError("SUBJECT_NOT_FOUND");

	try {
		const [row] = await db
			.insert(studySession)
			.values({ ...input, userId, status: "active" })
			.onConflictDoNothing({ target: studySession.id })
			.returning();
		if (row) return row;
	} catch (error) {
		if (isUniqueViolation(error, ONE_ACTIVE_SESSION_INDEX)) {
			throw await activeSessionConflict(db, userId);
		}
		throw error;
	}

	const raced = await getSessionById(db, userId, input.id);
	if (!raced) throw new SessionError("SESSION_NOT_FOUND");
	return raced;
}

async function loadEvents(tx: Tx, sessionId: string) {
	return tx
		.select()
		.from(sessionEvent)
		.where(eq(sessionEvent.sessionId, sessionId));
}

function parseEvents(
	rows: Awaited<ReturnType<typeof loadEvents>>,
): SessionEvent[] {
	return sessionEventSchema.array().parse(rows);
}

async function saveEvents(
	tx: Tx,
	session: StudySession,
	incoming: ClientEvent[],
	now: Date,
) {
	checkEvents(session, incoming, now);
	const stored = await loadEvents(tx, session.id);
	const storedIds = new Set(stored.map((event) => event.id));
	const fresh = [
		...new Map(incoming.map((event) => [event.id, event])).values(),
	].filter((event) => !storedIds.has(event.id));
	const counted = parseEvents(
		stored.filter((event) => event.ignoredReason === null),
	);

	const { kept, ignored } = splitByTrackingDevice(
		[...counted, ...fresh],
		session.deviceId,
	);
	const freshIds = new Set(fresh.map((event) => event.id));
	const newKept = kept.filter((event) => freshIds.has(event.id));
	const newIgnored = ignored.filter((event) => freshIds.has(event.id));
	const rows = [
		...newKept.map((event) => ({
			...event,
			sessionId: session.id,
			ignoredReason: null,
		})),
		...newIgnored.map((event) => ({
			...event,
			sessionId: session.id,
			ignoredReason: "not_tracking_device" as const,
		})),
	];
	if (rows.length > 0) {
		await tx.insert(sessionEvent).values(rows).onConflictDoNothing();
	}
	return {
		accepted: newKept.length,
		duplicates: incoming.length - fresh.length,
		ignored: newIgnored.length,
	};
}

export async function syncEvents(
	db: Database,
	userId: string,
	input: { sessionId: string; events: ClientEvent[] },
	now: Date,
) {
	return db.transaction(async (tx) => {
		const session = await lockOwnSession(tx, userId, input.sessionId);
		assertActive(session);
		return saveEvents(tx, session, input.events, now);
	});
}

export async function extendSession(
	db: Database,
	userId: string,
	input: {
		sessionId: string;
		deviceId: string;
		eventId: string;
		minutes: number;
	},
	now: Date,
): Promise<StudySession> {
	return db.transaction(async (tx) => {
		const session = await lockOwnSession(tx, userId, input.sessionId);
		assertActive(session);
		assertTrackingDevice(session, input.deviceId);
		if (session.extendedMinutes > 0) throw new SessionError("ALREADY_EXTENDED");
		if (session.plannedMinutes + input.minutes > SESSION_LIMITS.maxMinutes) {
			throw new SessionError("SESSION_TOO_LONG");
		}
		const updated = await updateSession(tx, session.id, {
			extendedMinutes: input.minutes,
		});
		await tx.insert(sessionEvent).values({
			id: input.eventId,
			sessionId: session.id,
			kind: "extended",
			deviceId: input.deviceId,
			occurredAt: now,
			data: { minutes: input.minutes },
		});
		return updated;
	});
}

export async function transferSession(
	db: Database,
	userId: string,
	input: { sessionId: string; deviceId: string; eventId: string },
	now: Date,
): Promise<StudySession> {
	return db.transaction(async (tx) => {
		const session = await lockOwnSession(tx, userId, input.sessionId);
		assertActive(session);
		if (session.deviceId === input.deviceId) return session;

		const updated = await updateSession(tx, session.id, {
			deviceId: input.deviceId,
		});
		await tx.insert(sessionEvent).values({
			id: input.eventId,
			sessionId: session.id,
			kind: "transferred",
			deviceId: input.deviceId,
			occurredAt: now,
			data: { from: session.deviceId, to: input.deviceId },
		});
		return updated;
	});
}

export type FinishInput = {
	sessionId: string;
	deviceId: string;
	outcome: FinishedStatus;
	endedAt: Date;
	events: ClientEvent[];
};

export async function finishSession(
	db: Database,
	userId: string,
	input: FinishInput,
	now: Date,
): Promise<StudySession> {
	return db.transaction(async (tx) => {
		const session = await lockOwnSession(tx, userId, input.sessionId);
		if (session.status !== "active") return session;
		assertTrackingDevice(session, input.deviceId);
		if (input.endedAt < session.startedAt)
			throw new SessionError("END_BEFORE_START");
		if (isInFuture(input.endedAt, now)) throw new SessionError("END_IN_FUTURE");

		await saveEvents(tx, session, input.events, now);
		const counted = parseEvents(
			await tx
				.select()
				.from(sessionEvent)
				.where(
					and(
						eq(sessionEvent.sessionId, session.id),
						isNull(sessionEvent.ignoredReason),
					),
				),
		);
		const totals = computeTotals(
			{ ...session, endedAt: input.endedAt },
			counted,
		);

		const finished = await updateSession(tx, session.id, {
			status: input.outcome,
			endedAt: input.endedAt,
			...totals,
		});

		await rebuildDailyStat(
			tx,
			userId,
			localDate(session.startedAt, session.timezone),
		);
		await rebuildStreak(tx, userId);
		return finished;
	});
}

export async function rebuildDailyStat(db: Db, userId: string, day: string) {
	const from = startOfUtcDay(addDays(day, -SESSION_RULES.maxUtcOffsetDays));
	const to = startOfUtcDay(addDays(day, 1 + SESSION_RULES.maxUtcOffsetDays));

	const candidates = await db
		.select()
		.from(studySession)
		.where(
			and(
				eq(studySession.userId, userId),
				inArray(studySession.status, COUNTED_STATUSES),
				gte(studySession.startedAt, from),
				lt(studySession.startedAt, to),
			),
		);
	const sessions = candidates.filter(
		(s) => localDate(s.startedAt, s.timezone) === day,
	);

	const totals = {
		studiedSeconds: sessions.reduce((sum, s) => sum + s.studiedSeconds, 0),
		deepLockSeconds: sessions
			.filter((s) => s.mode === "deep_lock")
			.reduce((sum, s) => sum + s.studiedSeconds, 0),
		pages: sessions.reduce((sum, s) => sum + s.pages, 0),
		sessions: sessions.length,
	};
	await db
		.insert(dailyStat)
		.values({ userId, localDate: day, ...totals })
		.onConflictDoUpdate({
			target: [dailyStat.userId, dailyStat.localDate],
			set: totals,
		});
}

export async function rebuildStreak(db: Db, userId: string) {
	const sessions = await db
		.select()
		.from(studySession)
		.where(
			and(
				eq(studySession.userId, userId),
				eq(studySession.mode, "deep_lock"),
				inArray(studySession.status, COUNTED_STATUSES),
			),
		);
	const finished = sessions.flatMap((s): StreakSession[] =>
		s.endedAt
			? [
					{
						day: localDate(s.startedAt, s.timezone),
						endedAt: s.endedAt,
						mode: s.mode,
						status: s.status,
						studiedSeconds: s.studiedSeconds,
					},
				]
			: [],
	);
	const result = computeStreak(finished);
	await db
		.insert(streak)
		.values({ userId, ...result })
		.onConflictDoUpdate({ target: streak.userId, set: result });
}
