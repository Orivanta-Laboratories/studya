import { useSyncExternalStore } from "react";
import { SESSION_TYPE_INFO } from "@/features/session/copy";
import type { LockMode, SessionType } from "@/features/session/model";

export const DURATION_STEP_MINUTES = 5;
export const MIN_DURATION_MINUTES = 5;

const DEFAULT_TYPE: SessionType = "deep_work";
const DEFAULT_MODE: LockMode = "deep_lock";

export type LockInDraft = {
	subject: { id: string; name: string } | null;
	type: SessionType;
	mode: LockMode;
	minutes: number;
};

let draft: LockInDraft = {
	subject: null,
	type: DEFAULT_TYPE,
	mode: DEFAULT_MODE,
	minutes: SESSION_TYPE_INFO[DEFAULT_TYPE].defaultMinutes,
};
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

export function updateDraft(change: Partial<LockInDraft>) {
	draft = { ...draft, ...change };
	for (const listener of listeners) listener();
}

export function chooseType(type: SessionType) {
	const minutes = SESSION_TYPE_INFO[type].defaultMinutes;
	updateDraft(minutes === null ? { type } : { type, minutes });
}

export function useDraft(): LockInDraft {
	return useSyncExternalStore(subscribe, () => draft);
}

export function getDraft(): LockInDraft {
	return draft;
}
