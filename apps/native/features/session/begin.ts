import type { LockInDraft } from "@/features/lock-in/draft";
import { getDeviceId } from "@/lib/device";
import { uuidv7 } from "@/lib/ids";
import { currentTimezone } from "@/lib/timezone";

import type { SessionRules } from "./model";
import { replaceLocalSession } from "./store";

export async function beginSession(
	draft: LockInDraft & { subject: { id: string; name: string } },
	rules: SessionRules,
	startedAt: Date = new Date(),
) {
	const deviceId = await getDeviceId();
	replaceLocalSession({
		id: uuidv7(startedAt.getTime()),
		subject: draft.subject,
		type: draft.type,
		mode: draft.mode,
		plannedMinutes: draft.minutes,
		extendedMinutes: 0,
		startedAt,
		timezone: currentTimezone(),
		deviceId,
		serverStarted: false,
		pending: [],
		synced: [],
		syncedPages: 0,
		heartbeatAt: startedAt,
		interruptedAt: null,
		ending: null,
		conflict: null,
		rules,
	});
}
