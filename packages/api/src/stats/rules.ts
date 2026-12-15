import { addDays } from "../time";

export const STREAK_STATES = ["counted_today", "at_risk", "none"] as const;
export type StreakState = (typeof STREAK_STATES)[number];

export function streakStatus(
	saved: { current: number; lastCountedDate: string | null },
	today: string,
): { current: number; state: StreakState } {
	if (saved.current === 0) return { current: 0, state: "none" };
	if (saved.lastCountedDate === today) {
		return { current: saved.current, state: "counted_today" };
	}
	if (saved.lastCountedDate === addDays(today, -1)) {
		return { current: saved.current, state: "at_risk" };
	}
	return { current: 0, state: "none" };
}

export type DayTotals = {
	date: string;
	studiedSeconds: number;
	deepLockSeconds: number;
	pages: number;
	sessions: number;
};

export function fillWeek(
	days: string[],
	rows: ReadonlyArray<DayTotals>,
): DayTotals[] {
	return days.map(
		(date) =>
			rows.find((row) => row.date === date) ?? {
				date,
				studiedSeconds: 0,
				deepLockSeconds: 0,
				pages: 0,
				sessions: 0,
			},
	);
}

export function sumWeek(days: ReadonlyArray<DayTotals>) {
	return days.reduce(
		(total, day) => ({
			studiedSeconds: total.studiedSeconds + day.studiedSeconds,
			deepLockSeconds: total.deepLockSeconds + day.deepLockSeconds,
			pages: total.pages + day.pages,
			sessions: total.sessions + day.sessions,
		}),
		{ studiedSeconds: 0, deepLockSeconds: 0, pages: 0, sessions: 0 },
	);
}
