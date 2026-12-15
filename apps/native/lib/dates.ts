const MS_PER_DAY = 86_400_000;
const DAYS_PER_WEEK = 7;
const THURSDAY_OFFSET = 3;
const ISO_SUNDAY = 7;
const JANUARY = 0;
const FIRST_DAY = 1;

export function isoWeekNumber(isoDate: string): number {
	const date = new Date(`${isoDate}T00:00:00Z`);
	const weekday = date.getUTCDay() || ISO_SUNDAY;
	const thursday = new Date(date);
	thursday.setUTCDate(date.getUTCDate() + THURSDAY_OFFSET + 1 - weekday);
	const yearStart = Date.UTC(thursday.getUTCFullYear(), JANUARY, FIRST_DAY);
	return Math.ceil(
		((thursday.getTime() - yearStart) / MS_PER_DAY + 1) / DAYS_PER_WEEK,
	);
}

export function weekdayInitial(isoDate: string): string {
	return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString([], {
		weekday: "narrow",
		timeZone: "UTC",
	});
}
