import type { AppRouterClient } from "@studya/api/routers/index";
import type { SessionEvent } from "@studya/api/sessions/events";
import { z } from "zod";

type StartInput = Parameters<AppRouterClient["sessions"]["start"]>[0];
type FinishInput = Parameters<AppRouterClient["sessions"]["finish"]>[0];

export type SessionType = StartInput["type"];
export type LockMode = StartInput["mode"];
export type Outcome = FinishInput["outcome"];
export type SessionStatus = Awaited<
	ReturnType<AppRouterClient["sessions"]["get"]>
>["session"]["status"];
export type SessionRules = Awaited<
	ReturnType<AppRouterClient["sessions"]["rules"]>
>;

type PhoneEventKind = Exclude<
	SessionEvent["kind"],
	"pages_logged" | "extended" | "transferred" | "blocked_app_opened"
>;

export const PHONE_EVENT_KINDS = [
	"pause",
	"resume",
	"break_start",
	"break_end",
	"emergency_unlock",
	"interrupted",
] as const satisfies readonly PhoneEventKind[];

export const CLOCK_EVENT_KINDS = [
	"pause",
	"resume",
	"break_start",
	"break_end",
	"interrupted",
	"emergency_unlock",
	"extended",
	"transferred",
	"blocked_app_opened",
] as const satisfies readonly Exclude<SessionEvent["kind"], "pages_logged">[];

const OUTCOMES = [
	"completed",
	"ended_early",
	"discarded",
] as const satisfies readonly Outcome[];

export const SESSION_TYPES = [
	"sprint",
	"deep_work",
	"marathon",
	"exam_cram",
	"recall",
	"group_room",
] as const satisfies readonly SessionType[];

export const LOCK_MODES = [
	"deep_lock",
	"flow",
] as const satisfies readonly LockMode[];

const pagesEvent = z.object({
	id: z.string(),
	kind: z.literal("pages_logged"),
	occurredAt: z.coerce.date(),
	data: z.object({ pages: z.number().int().positive() }),
});

const plainEvent = z.object({
	id: z.string(),
	kind: z.enum(PHONE_EVENT_KINDS),
	occurredAt: z.coerce.date(),
	data: z.object({}),
});

export const localEventSchema = z.discriminatedUnion("kind", [
	pagesEvent,
	plainEvent,
]);
export type LocalEvent = z.infer<typeof localEventSchema>;

const syncedClockEvent = z.object({
	kind: z.enum(CLOCK_EVENT_KINDS),
	at: z.coerce.date(),
});

export const CONFLICTS = ["other_device", "rejected"] as const;
export type Conflict = (typeof CONFLICTS)[number];

export const sessionRulesSchema = z.object({
	maxMinutes: z.number().int(),
	maxExtensionMinutes: z.number().int(),
	streakMinSeconds: z.number().int(),
	flow: z.object({
		maxPauses: z.number().int(),
		pauseAutoResumeMinutes: z.number().int(),
		breakMinutes: z.number().int(),
	}),
	emergencyUnlocksPerWeek: z.number().int(),
}) satisfies z.ZodType<SessionRules>;

export const localSessionSchema = z.object({
	id: z.string(),
	subject: z.object({ id: z.string(), name: z.string() }),
	type: z.enum(SESSION_TYPES),
	mode: z.enum(LOCK_MODES),
	plannedMinutes: z.number().int().positive(),
	extendedMinutes: z.number().int().nonnegative(),
	startedAt: z.coerce.date(),
	timezone: z.string(),
	deviceId: z.string(),
	serverStarted: z.boolean(),
	pending: z.array(localEventSchema),
	synced: z.array(syncedClockEvent),
	syncedPages: z.number().int().nonnegative(),
	heartbeatAt: z.coerce.date(),
	interruptedAt: z.coerce.date().nullable(),
	ending: z
		.object({ outcome: z.enum(OUTCOMES), endedAt: z.coerce.date() })
		.nullable(),
	conflict: z.enum(CONFLICTS).nullable(),
	rules: sessionRulesSchema,
});
export type LocalSession = z.infer<typeof localSessionSchema>;
export type SyncedClockEvent = z.infer<typeof syncedClockEvent>;
