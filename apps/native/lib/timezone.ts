export function currentTimezone(): string {
	return Intl.DateTimeFormat().resolvedOptions().timeZone;
}
