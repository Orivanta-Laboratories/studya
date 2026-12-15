import { MS_PER_SECOND } from "@studya/api/time";
import { useEffect, useState } from "react";

import { recordEvent } from "./actions";
import { type LiveState, liveState } from "./live-state";
import type { LocalSession } from "./model";
import { useLocalSession } from "./store";

const TICK_MS = MS_PER_SECOND;

export function useNow(): Date {
	const [now, setNow] = useState(() => new Date());
	useEffect(() => {
		const timer = setInterval(() => setNow(new Date()), TICK_MS);
		return () => clearInterval(timer);
	}, []);
	return now;
}

export function useLive(): {
	session: LocalSession;
	state: LiveState;
	now: Date;
} | null {
	const session = useLocalSession();
	const now = useNow();
	const state = session ? liveState(session, now) : null;

	const autoEndsAt = state?.autoEndsAt?.getTime() ?? null;
	const phase = state?.phase;
	useEffect(() => {
		if (autoEndsAt === null || autoEndsAt > now.getTime()) return;
		recordEvent(
			phase === "break" ? "break_end" : "resume",
			new Date(autoEndsAt),
		);
	}, [autoEndsAt, phase, now]);

	if (!session || !state) return null;
	return { session, state, now };
}
