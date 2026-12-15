export const MS_PER_SECOND = 1000;
export const SECONDS_PER_MINUTE = 60;
export const MS_PER_MINUTE = SECONDS_PER_MINUTE * MS_PER_SECOND;

const ISO_DATE_LOCALE = "en-CA";
const ISO_DATE_LENGTH = "YYYY-MM-DD".length;

export function localDate(time: Date, timezone: string): string {
	return new Intl.DateTimeFormat(ISO_DATE_LOCALE, {
		timeZone: timezone,
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).format(time);
}

export function isValidTimezone(timezone: string): boolean {
	try {
		new Intl.DateTimeFormat(ISO_DATE_LOCALE, { timeZone: timezone });
		return true;
	} catch {
		return false;
	}
}

export function startOfUtcDay(day: string): Date {
	return new Date(`${day}T00:00:00Z`);
}

export function addDays(day: string, days: number): string {
	const date = startOfUtcDay(day);
	date.setUTCDate(date.getUTCDate() + days);
	return date.toISOString().slice(0, ISO_DATE_LENGTH);
}
