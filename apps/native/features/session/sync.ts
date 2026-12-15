import { isDefinedError, safe } from "@orpc/client";
import { z } from "zod";

import { client } from "@/utils/orpc";

import { clearInFlight, markInFlight } from "./in-flight";
import type { LocalSession, Outcome, SyncedClockEvent } from "./model";
import {
	getLocalSession,
	replaceLocalSession,
	updateLocalSession,
} from "./store";

export type FlushResult =
	| { kind: "idle" }
	| { kind: "synced" }
	| { kind: "offline" }
	| { kind: "conflict" }
	| { kind: "finished"; sessionId: string; outcome: Outcome }
	| { kind: "gone" };

const eventErrorData = z.object({ eventId: z.string() });

type SyncCall = Parameters<typeof client.sessions.sync>[0];
const callSync = (input: SyncCall) => safe(client.sessions.sync(input));
type CallError = NonNullable<Awaited<ReturnType<typeof callSync>>["error"]>;

let running: Promise<FlushResult> | null = null;

export function flushSession(): Promise<FlushResult> {
	running ??= flush().finally(() => {
		running = null;
	});
	return running;
}

function eventIdOf(data: unknown): string | null {
	const parsed = eventErrorData.safeParse(data);
	return parsed.success ? parsed.data.eventId : null;
}

function dropEvent(eventId: string) {
	updateLocalSession((session) => ({
		...session,
		pending: session.pending.filter((event) => event.id !== eventId),
	}));
}

function setConflict(conflict: LocalSession["conflict"]) {
	updateLocalSession((session) => ({ ...session, conflict }));
}

function compact(sentIds: ReadonlySet<string>) {
	updateLocalSession((session) => {
		const sent = session.pending.filter((event) => sentIds.has(event.id));
		const pages = sent.reduce(
			(sum, event) =>
				event.kind === "pages_logged" ? sum + event.data.pages : sum,
			0,
		);
		const clock = sent.flatMap((event): SyncedClockEvent[] =>
			event.kind === "pages_logged"
				? []
				: [{ kind: event.kind, at: event.occurredAt }],
		);
		return {
			...session,
			pending: session.pending.filter((event) => !sentIds.has(event.id)),
			synced: [...session.synced, ...clock],
			syncedPages: session.syncedPages + pages,
		};
	});
}

async function start(session: LocalSession): Promise<FlushResult | null> {
	const { error, isDefined } = await safe(
		client.sessions.start({
			id: session.id,
			subjectId: session.subject.id,
			type: session.type,
			mode: session.mode,
			plannedMinutes: session.plannedMinutes,
			deviceId: session.deviceId,
			timezone: session.timezone,
			startedAt: session.startedAt,
		}),
	);
	if (!error) {
		updateLocalSession((current) => ({ ...current, serverStarted: true }));
		return null;
	}
	if (!isDefined) return { kind: "offline" };
	if (
		error.code === "SESSION_ALREADY_ACTIVE" &&
		error.data.sessionId === session.id
	) {
		updateLocalSession((current) => ({ ...current, serverStarted: true }));
		return null;
	}
	setConflict(
		error.code === "SESSION_ALREADY_ACTIVE" ? "other_device" : "rejected",
	);
	return { kind: "conflict" };
}

async function sendPending(session: LocalSession): Promise<FlushResult> {
	const events = session.pending;
	const ids = new Set(events.map((event) => event.id));
	const payload = events.map((event) => ({
		...event,
		deviceId: session.deviceId,
	}));
	markInFlight(ids);
	try {
		if (session.ending) {
			const { error, isDefined } = await safe(
				client.sessions.finish({
					sessionId: session.id,
					deviceId: session.deviceId,
					outcome: session.ending.outcome,
					endedAt: session.ending.endedAt,
					events: payload,
				}),
			);
			if (!error) {
				replaceLocalSession(null);
				return {
					kind: "finished",
					sessionId: session.id,
					outcome: session.ending.outcome,
				};
			}
			return handleError(error, isDefined);
		}

		const { error, isDefined } = await callSync({
			sessionId: session.id,
			events: payload,
		});
		if (!error) {
			compact(ids);
			return { kind: "synced" };
		}
		return handleError(error, isDefined);
	} finally {
		clearInFlight(ids);
	}
}

function handleError(error: CallError, isDefined: boolean): FlushResult {
	if (!isDefined || !isDefinedError(error)) return { kind: "offline" };
	switch (error.code) {
		case "NOT_TRACKING_DEVICE":
			setConflict("other_device");
			return { kind: "conflict" };
		case "SESSION_NOT_FOUND":
		case "SESSION_FINISHED":
			replaceLocalSession(null);
			return { kind: "gone" };
		default: {
			const eventId = eventIdOf(error.data);
			if (eventId) {
				dropEvent(eventId);
				return { kind: "synced" };
			}
			setConflict("rejected");
			return { kind: "conflict" };
		}
	}
}

async function flush(): Promise<FlushResult> {
	const session = getLocalSession();
	if (!session || session.conflict) return { kind: "idle" };

	if (!session.serverStarted) {
		const blocked = await start(session);
		if (blocked) return blocked;
	}

	const current = getLocalSession();
	if (!current) return { kind: "gone" };
	if (!current.ending && current.pending.length === 0) return { kind: "idle" };
	return sendPending(current);
}
