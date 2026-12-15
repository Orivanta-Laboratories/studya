const inFlight = new Set<string>();

export function isInFlight(eventId: string): boolean {
	return inFlight.has(eventId);
}

export function markInFlight(eventIds: Iterable<string>) {
	for (const id of eventIds) inFlight.add(id);
}

export function clearInFlight(eventIds: Iterable<string>) {
	for (const id of eventIds) inFlight.delete(id);
}
