import type { lockMode, sessionStatus } from "@studya/db/schema/study";

import { addDays, MS_PER_MINUTE, SECONDS_PER_MINUTE } from "../time";
import { byTime } from "./clock";
import { SessionError } from "./errors";
import type { ClientEvent, SessionEvent, TransferredEvent } from "./events";

export type LockMode = (typeof lockMode.enumValues)[number];
export type SessionStatus = (typeof sessionStatus.enumValues)[number];
export type FinishedStatus = Exclude<SessionStatus, "active">;

export const SESSION_RULES = {
	streakMinSeconds: 25 * SECONDS_PER_MINUTE,
	clockSkewMs: 2 * MS_PER_MINUTE,
	maxUtcOffsetDays: 1,
} as const;

export const FLOW_RULES = {
	maxPauses: 2,
	pauseAutoResumeMinutes: 3,
	breakMinutes: 5,
} as const;

export const EMERGENCY_UNLOCK_RULES = {
	perWeek: 2,
} as const;

export const COUNTED_STATUSES = [
	"completed",
	"ended_early",
] as const satisfies FinishedStatus[];

const DEEP_LOCK_FORBIDDEN_KINDS = new Set<SessionEvent["kind"]>([
	"pause",
	"break_start",
]);

export function isInFuture(time: Date, now: Date): boolean {
	return time.getTime() > now.getTime() + SESSION_RULES.clockSkewMs;
}

export function checkEvents(
	session: { startedAt: Date; mode: LockMode },
	events: ClientEvent[],
	now: Date,
): void {
	for (const event of events) {
		if (event.occurredAt < session.startedAt) {
			throw new SessionError("EVENT_BEFORE_START", { eventId: event.id });
		}
		if (isInFuture(event.occurredAt, now)) {
			throw new SessionError("EVENT_IN_FUTURE", { eventId: event.id });
		}
		if (
			session.mode === "deep_lock" &&
			DEEP_LOCK_FORBIDDEN_KINDS.has(event.kind)
		) {
			throw new SessionError("DEEP_LOCK_CANNOT_PAUSE", { eventId: event.id });
		}
	}
}

export function checkPauseLimit(
	events: SessionEvent[],
	freshIds: ReadonlySet<string>,
): void {
	const pauses = [...events]
		.sort(byTime)
		.filter((event) => event.kind === "pause");
	const over = pauses
		.slice(FLOW_RULES.maxPauses)
		.find((event) => freshIds.has(event.id));
	if (over) throw new SessionError("PAUSE_LIMIT_REACHED", { eventId: over.id });
}

export function emergencyUnlocksLeft(usedThisWeek: number): number {
	return Math.max(0, EMERGENCY_UNLOCK_RULES.perWeek - usedThisWeek);
}

function isTransfer(event: SessionEvent): event is TransferredEvent {
	return event.kind === "transferred";
}

export function splitByTrackingDevice(
	events: SessionEvent[],
	currentDeviceId: string,
): { kept: SessionEvent[]; ignored: SessionEvent[] } {
	const sorted = [...events].sort(byTime);
	let tracking = sorted.find(isTransfer)?.data.from ?? currentDeviceId;

	const kept: SessionEvent[] = [];
	const ignored: SessionEvent[] = [];
	for (const event of sorted) {
		if (isTransfer(event)) {
			tracking = event.data.to;
			kept.push(event);
		} else if (event.deviceId === tracking) {
			kept.push(event);
		} else {
			ignored.push(event);
		}
	}
	return { kept, ignored };
}

export type StreakSession = {
	day: string;
	endedAt: Date;
	mode: LockMode;
	status: SessionStatus;
	studiedSeconds: number;
};

export function computeStreak(sessions: StreakSession[]): {
	current: number;
	longest: number;
	lastCountedDate: string | null;
} {
	let current = 0;
	let longest = 0;
	let last: string | null = null;

	const sorted = [...sessions].sort(
		(a, b) => a.endedAt.getTime() - b.endedAt.getTime(),
	);
	for (const session of sorted) {
		if (session.mode !== "deep_lock") continue;
		if (session.status === "ended_early") {
			current = 0;
			continue;
		}
		if (
			session.status !== "completed" ||
			session.studiedSeconds < SESSION_RULES.streakMinSeconds
		) {
			continue;
		}

		if (last === session.day) current = Math.max(current, 1);
		else if (last !== null && addDays(last, 1) === session.day) current += 1;
		else current = 1;
		last = session.day;
		longest = Math.max(longest, current);
	}
	return { current, longest, lastCountedDate: last };
}
