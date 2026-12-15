import type { AppRouterClient } from "@studya/api/routers/index";

import { getDeviceId } from "@/lib/device";
import { uuidv7 } from "@/lib/ids";
import { client } from "@/utils/orpc";

import type { LocalSession, SessionRules, SyncedClockEvent } from "./model";
import { replaceLocalSession } from "./store";

type ActiveSession = NonNullable<
	Awaited<ReturnType<AppRouterClient["sessions"]["active"]>>
>;
type SessionDetail = Awaited<ReturnType<AppRouterClient["sessions"]["get"]>>;

function toLocal(
	detail: SessionDetail,
	deviceId: string,
	rules: SessionRules,
): LocalSession {
	const { session, subject, events } = detail;
	return {
		id: session.id,
		subject,
		type: session.type,
		mode: session.mode,
		plannedMinutes: session.plannedMinutes,
		extendedMinutes: session.extendedMinutes,
		startedAt: session.startedAt,
		timezone: session.timezone,
		deviceId,
		serverStarted: true,
		pending: [],
		synced: events.flatMap((event): SyncedClockEvent[] =>
			event.kind === "pages_logged"
				? []
				: [{ kind: event.kind, at: event.occurredAt }],
		),
		syncedPages: events.reduce(
			(sum, event) =>
				event.kind === "pages_logged" ? sum + event.data.pages : sum,
			0,
		),
		heartbeatAt: new Date(),
		interruptedAt: null,
		ending: null,
		conflict: null,
		rules,
	};
}

export async function continueOnThisPhone(active: ActiveSession) {
	const deviceId = await getDeviceId();
	if (active.deviceId !== deviceId) {
		await client.sessions.transfer({
			sessionId: active.id,
			deviceId,
			eventId: uuidv7(),
		});
	}
	const [detail, rules] = await Promise.all([
		client.sessions.get({ id: active.id }),
		client.sessions.rules(),
	]);
	replaceLocalSession(toLocal(detail, deviceId, rules));
}
