import * as SecureStore from "expo-secure-store";
import { useSyncExternalStore } from "react";

import { type LocalSession, localSessionSchema } from "./model";

const STORAGE_KEY = "studya.live-session";

type StoreState = { loaded: boolean; session: LocalSession | null };

let state: StoreState = { loaded: false, session: null };
let writes: Promise<void> = Promise.resolve();
const listeners = new Set<() => void>();

function emit() {
	for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

function persist(session: LocalSession | null) {
	writes = writes
		.then(() =>
			session
				? SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(session))
				: SecureStore.deleteItemAsync(STORAGE_KEY),
		)
		.catch((error: unknown) => {
			console.error("Saving the live session failed", error);
		});
}

function setSession(session: LocalSession | null) {
	state = { loaded: true, session };
	emit();
	persist(session);
}

function parseStored(raw: string): LocalSession | null {
	try {
		const parsed = localSessionSchema.safeParse(JSON.parse(raw));
		return parsed.success ? parsed.data : null;
	} catch {
		return null;
	}
}

export function getLocalSession(): LocalSession | null {
	return state.session;
}

export async function loadLocalSession(): Promise<LocalSession | null> {
	if (state.loaded) return state.session;
	const raw = await SecureStore.getItemAsync(STORAGE_KEY);
	const session = raw ? parseStored(raw) : null;
	if (raw && !session) await SecureStore.deleteItemAsync(STORAGE_KEY);
	state = { loaded: true, session };
	emit();
	return session;
}

export function replaceLocalSession(session: LocalSession | null) {
	setSession(session);
}

export function updateLocalSession(
	update: (session: LocalSession) => LocalSession | null,
) {
	if (!state.session) return;
	setSession(update(state.session));
}

export function useLocalSession(): LocalSession | null {
	return useSyncExternalStore(subscribe, () => state.session);
}

export function useLocalSessionLoaded(): boolean {
	return useSyncExternalStore(subscribe, () => state.loaded);
}

export function subscribeToLocalSession(listener: () => void) {
	return subscribe(listener);
}
