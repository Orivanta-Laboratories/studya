import { SESSION_LIMITS, sessionEventKind } from "@studya/db/schema/study";
import { z } from "zod";

export const SESSION_EVENT_LIMITS = {
	maxPagesPerEvent: 1000,
	maxEventsPerRequest: 2000,
	maxDeviceIdLength: 200,
} as const;

export const recordId = z.uuid({ version: "v7" });
export const deviceId = z
	.string()
	.trim()
	.min(1)
	.max(SESSION_EVENT_LIMITS.maxDeviceIdLength);

const eventKind = z.enum(sessionEventKind.enumValues);
const plainEventKind = eventKind.exclude([
	"pages_logged",
	"extended",
	"transferred",
]);

const eventFields = { id: recordId, deviceId, occurredAt: z.coerce.date() };

const pagesLoggedEvent = z.object({
	...eventFields,
	kind: z.literal("pages_logged"),
	data: z.strictObject({
		pages: z.number().int().min(1).max(SESSION_EVENT_LIMITS.maxPagesPerEvent),
	}),
});

const plainEvent = z.object({
	...eventFields,
	kind: plainEventKind,
	data: z.strictObject({}).default({}),
});

const extendedEvent = z.object({
	...eventFields,
	kind: z.literal("extended"),
	data: z.strictObject({
		minutes: z.number().int().min(1).max(SESSION_LIMITS.maxExtensionMinutes),
	}),
});

const transferredEvent = z.object({
	...eventFields,
	kind: z.literal("transferred"),
	data: z.strictObject({ from: deviceId, to: deviceId }),
});

export const clientEventSchema = z.discriminatedUnion("kind", [
	pagesLoggedEvent,
	plainEvent,
]);
export const clientEventsSchema = z
	.array(clientEventSchema)
	.max(SESSION_EVENT_LIMITS.maxEventsPerRequest);

export const sessionEventSchema = z.discriminatedUnion("kind", [
	pagesLoggedEvent,
	plainEvent,
	extendedEvent,
	transferredEvent,
]);

export type ClientEvent = z.infer<typeof clientEventSchema>;
export type SessionEvent = z.infer<typeof sessionEventSchema>;
export type TransferredEvent = z.infer<typeof transferredEvent>;
export type ExtendedEvent = z.infer<typeof extendedEvent>;
