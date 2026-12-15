import { type ClockEvent, computeTotals } from "@studya/api/sessions/clock";
import { MS_PER_MINUTE, SECONDS_PER_MINUTE } from "@studya/api/time";

import type { LocalSession } from "./model";

export type Phase = "studying" | "paused" | "break" | "interrupted";

const PHASE_BY_KIND: Partial<Record<ClockEvent["kind"], Phase>> = {
	pause: "paused",
	break_start: "break",
	interrupted: "interrupted",
	resume: "studying",
	break_end: "studying",
};

export function clockEvents(session: LocalSession): ClockEvent[] {
	return [
		...session.synced.map(
			(event, index): ClockEvent => ({
				id: `synced-${index}`,
				kind: event.kind,
				occurredAt: event.at,
			}),
		),
		...session.pending,
	];
}

function byOccurrence(a: ClockEvent, b: ClockEvent) {
	return a.occurredAt.getTime() - b.occurredAt.getTime();
}

export function currentPhase(session: LocalSession): {
	phase: Phase;
	since: Date;
} {
	let phase: Phase = "studying";
	let since = session.startedAt;
	for (const event of clockEvents(session).sort(byOccurrence)) {
		const next = PHASE_BY_KIND[event.kind];
		if (next) {
			phase = next;
			since = event.occurredAt;
		}
	}
	return { phase, since };
}

export type LiveState = {
	phase: Phase;
	phaseSince: Date;
	studiedSeconds: number;
	pages: number;
	capSeconds: number;
	remainingSeconds: number;
	pausesUsed: number;
	autoEndsAt: Date | null;
};

export function liveState(session: LocalSession, now: Date): LiveState {
	const { rules } = session;
	const events = clockEvents(session).sort(byOccurrence);
	const endedAt = session.ending?.endedAt ?? now;
	const totals = computeTotals(
		{
			startedAt: session.startedAt,
			endedAt,
			plannedMinutes: session.plannedMinutes,
			extendedMinutes: session.extendedMinutes,
		},
		events,
	);

	const { phase, since: phaseSince } = currentPhase(session);

	const capSeconds =
		(session.plannedMinutes + session.extendedMinutes) * SECONDS_PER_MINUTE;
	const autoEndMinutes =
		phase === "paused"
			? rules.flow.pauseAutoResumeMinutes
			: phase === "break"
				? rules.flow.breakMinutes
				: null;

	return {
		phase,
		phaseSince,
		studiedSeconds: totals.studiedSeconds,
		pages: session.syncedPages + totals.pages,
		capSeconds,
		remainingSeconds: Math.max(0, capSeconds - totals.studiedSeconds),
		pausesUsed: events.filter((event) => event.kind === "pause").length,
		autoEndsAt:
			autoEndMinutes === null
				? null
				: new Date(phaseSince.getTime() + autoEndMinutes * MS_PER_MINUTE),
	};
}
