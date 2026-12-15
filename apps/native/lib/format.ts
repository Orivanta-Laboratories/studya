import { SECONDS_PER_MINUTE } from "@studya/api/time";

const MINUTES_PER_HOUR = 60;
const SECONDS_PER_HOUR = SECONDS_PER_MINUTE * MINUTES_PER_HOUR;
const CLOCK_PAD = 2;

function pad(value: number): string {
	return String(value).padStart(CLOCK_PAD, "0");
}

export function clock(totalSeconds: number): string {
	const seconds = Math.max(0, Math.floor(totalSeconds));
	const hours = Math.floor(seconds / SECONDS_PER_HOUR);
	const minutes = Math.floor((seconds % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
	const rest = seconds % SECONDS_PER_MINUTE;
	return hours > 0
		? `${hours}:${pad(minutes)}:${pad(rest)}`
		: `${minutes}:${pad(rest)}`;
}

export function duration(totalSeconds: number): string {
	const minutesTotal = Math.floor(
		Math.max(0, totalSeconds) / SECONDS_PER_MINUTE,
	);
	const hours = Math.floor(minutesTotal / MINUTES_PER_HOUR);
	const minutes = minutesTotal % MINUTES_PER_HOUR;
	if (hours === 0) return `${minutes} min`;
	if (minutes === 0) return `${hours} h`;
	return `${hours} h ${minutes} m`;
}

export function minutesLabel(minutes: number): string {
	return duration(minutes * SECONDS_PER_MINUTE);
}

export function pace(studiedSeconds: number, pages: number): string | null {
	if (pages === 0) return null;
	return clock(studiedSeconds / pages);
}

export function wholeMinutes(seconds: number): number {
	return Math.floor(seconds / SECONDS_PER_MINUTE);
}

export function timeOfDay(date: Date): string {
	return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function dayAndTime(date: Date): string {
	return date.toLocaleString([], {
		weekday: "short",
		day: "numeric",
		month: "short",
		hour: "2-digit",
		minute: "2-digit",
	});
}

export function days(count: number): string {
	return count === 1 ? "1 day" : `${count} days`;
}
