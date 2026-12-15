import { MS_PER_SECOND, SECONDS_PER_MINUTE } from "../time";
import type { SessionEvent } from "./events";

export type ClockEvent = Pick<SessionEvent, "id" | "kind" | "occurredAt"> &
	(
		| { kind: "pages_logged"; data: { pages: number } }
		| { kind: Exclude<SessionEvent["kind"], "pages_logged"> }
	);

const CLOCK_STOPPING_KINDS = new Set<SessionEvent["kind"]>([
	"pause",
	"break_start",
	"interrupted",
]);
const CLOCK_RESTARTING_KINDS = new Set<SessionEvent["kind"]>([
	"resume",
	"break_end",
]);

export const byTime = (
	a: Pick<SessionEvent, "id" | "occurredAt">,
	b: Pick<SessionEvent, "id" | "occurredAt">,
) =>
	a.occurredAt.getTime() - b.occurredAt.getTime() || a.id.localeCompare(b.id);

export function computeTotals(
	session: {
		startedAt: Date;
		endedAt: Date;
		plannedMinutes: number;
		extendedMinutes: number;
	},
	events: ReadonlyArray<ClockEvent>,
): { studiedSeconds: number; pages: number } {
	let studiedMs = 0;
	let pages = 0;
	let studying = true;
	let since = session.startedAt.getTime();
	const end = session.endedAt.getTime();

	for (const event of [...events].sort(byTime)) {
		const at = Math.min(event.occurredAt.getTime(), end);
		if (event.kind === "pages_logged") pages += event.data.pages;
		if (CLOCK_STOPPING_KINDS.has(event.kind) && studying) {
			studiedMs += at - since;
			studying = false;
		} else if (CLOCK_RESTARTING_KINDS.has(event.kind) && !studying) {
			since = at;
			studying = true;
		}
	}
	if (studying) studiedMs += Math.max(0, end - since);

	const capSeconds =
		(session.plannedMinutes + session.extendedMinutes) * SECONDS_PER_MINUTE;
	return {
		studiedSeconds: Math.min(Math.floor(studiedMs / MS_PER_SECOND), capSeconds),
		pages,
	};
}
