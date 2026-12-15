import { MS_PER_SECOND } from "@studya/api/time";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { AppState } from "react-native";

import { orpc } from "@/utils/orpc";

import { markInterrupted, touchHeartbeat } from "./actions";
import { liveState } from "./live-state";
import {
	getLocalSession,
	loadLocalSession,
	subscribeToLocalSession,
} from "./store";
import { flushSession } from "./sync";

const HEARTBEAT_MS = 15 * MS_PER_SECOND;
const INTERRUPTION_GAP_MS = 60 * MS_PER_SECOND;
const FLUSH_DELAY_MS = 2 * MS_PER_SECOND;

export function SessionRunner() {
	const router = useRouter();
	const queryClient = useQueryClient();

	useEffect(() => {
		let cancelled = false;
		let flushTimer: ReturnType<typeof setTimeout> | null = null;

		const flush = () => {
			flushSession()
				.then((result) => {
					if (result.kind === "finished" || result.kind === "gone") {
						return queryClient.invalidateQueries({
							queryKey: orpc.key(),
						});
					}
				})
				.catch((error: unknown) => {
					console.error("Session sync failed", error);
				});
		};

		const scheduleFlush = () => {
			if (flushTimer) clearTimeout(flushTimer);
			flushTimer = setTimeout(flush, FLUSH_DELAY_MS);
		};

		loadLocalSession()
			.then((session) => {
				if (cancelled || !session || session.ending || session.conflict) {
					return;
				}
				const now = new Date();
				const state = liveState(session, now);
				if (state.remainingSeconds === 0) {
					router.replace("/session/time-up");
				} else {
					if (
						state.phase === "studying" &&
						now.getTime() - session.heartbeatAt.getTime() > INTERRUPTION_GAP_MS
					) {
						markInterrupted(session.heartbeatAt);
					}
					router.replace(
						getLocalSession()?.interruptedAt
							? "/session/interrupted"
							: "/session/live",
					);
				}
				flush();
			})
			.catch((error: unknown) => {
				console.error("Loading the live session failed", error);
			});

		const unsubscribe = subscribeToLocalSession(scheduleFlush);
		const heartbeat = setInterval(() => {
			if (AppState.currentState === "active") touchHeartbeat();
			flush();
		}, HEARTBEAT_MS);
		const appState = AppState.addEventListener("change", (next) => {
			if (next === "active") flush();
			else touchHeartbeat();
		});

		return () => {
			cancelled = true;
			if (flushTimer) clearTimeout(flushTimer);
			unsubscribe();
			clearInterval(heartbeat);
			appState.remove();
		};
	}, [router, queryClient]);

	return null;
}
