import type { QueryClient } from "@tanstack/react-query";
import type { useRouter } from "expo-router";

import { orpc } from "@/utils/orpc";

import { requestEnd } from "./actions";
import type { Outcome } from "./model";
import { flushSession } from "./sync";

export async function finishAndShow(
	outcome: Outcome,
	router: ReturnType<typeof useRouter>,
	queryClient: QueryClient,
	endedAt: Date = new Date(),
) {
	requestEnd(outcome, endedAt);
	const result = await flushSession();
	await queryClient.invalidateQueries({ queryKey: orpc.key() });
	if (result.kind === "finished" && result.outcome !== "discarded") {
		router.replace({
			pathname: "/sessions/[id]",
			params: { id: result.sessionId, saved: "1" },
		});
		return;
	}
	router.replace("/");
}
