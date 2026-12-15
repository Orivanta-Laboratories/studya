import { uuidv7 } from "@/lib/ids";
import { isInFlight } from "./in-flight";
import type { LocalEvent, LocalSession, Outcome } from "./model";
import { updateLocalSession } from "./store";

type PlainKind = Exclude<LocalEvent["kind"], "pages_logged">;

function withEvent(session: LocalSession, event: LocalEvent): LocalSession {
	return { ...session, pending: [...session.pending, event] };
}

export function recordEvent(kind: PlainKind, at: Date = new Date()) {
	updateLocalSession((session) =>
		withEvent(session, {
			id: uuidv7(at.getTime()),
			kind,
			occurredAt: at,
			data: {},
		}),
	);
}

export function logPage(at: Date = new Date()) {
	updateLocalSession((session) => {
		const last = session.pending.at(-1);
		if (last?.kind === "pages_logged" && !isInFlight(last.id)) {
			return {
				...session,
				pending: [
					...session.pending.slice(0, -1),
					{ ...last, data: { pages: last.data.pages + 1 } },
				],
			};
		}
		return withEvent(session, {
			id: uuidv7(at.getTime()),
			kind: "pages_logged",
			occurredAt: at,
			data: { pages: 1 },
		});
	});
}

export function requestEnd(outcome: Outcome, endedAt: Date = new Date()) {
	updateLocalSession((session) => ({
		...session,
		ending: { outcome, endedAt },
	}));
}

export function resumeAfterInterruption(at: Date = new Date()) {
	updateLocalSession((session) =>
		withEvent(
			{ ...session, interruptedAt: null },
			{ id: uuidv7(at.getTime()), kind: "resume", occurredAt: at, data: {} },
		),
	);
}

export function markInterrupted(at: Date) {
	updateLocalSession((session) =>
		withEvent(
			{ ...session, interruptedAt: at },
			{
				id: uuidv7(at.getTime()),
				kind: "interrupted",
				occurredAt: at,
				data: {},
			},
		),
	);
}

export function touchHeartbeat(at: Date = new Date()) {
	updateLocalSession((session) =>
		session.ending ? session : { ...session, heartbeatAt: at },
	);
}
