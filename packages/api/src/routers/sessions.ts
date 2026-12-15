import { ORPCError } from "@orpc/server";
import {
	lockMode,
	SESSION_LIMITS,
	sessionStatus,
	sessionType,
	studySession,
} from "@studya/db/schema/study";
import { createSelectSchema } from "drizzle-orm/zod";
import { z } from "zod";

import { protectedProcedure } from "../index";
import {
	describeSessionError,
	SessionError,
	sessionErrors,
} from "../sessions/errors";
import { clientEventsSchema, deviceId, recordId } from "../sessions/events";
import {
	extendSession,
	finishSession,
	getActiveSession,
	startSession,
	syncEvents,
	transferSession,
} from "../sessions/service";

const TIMEZONE_MAX_LENGTH = 64;

const sessionOutput = createSelectSchema(studySession);
const syncOutput = z.object({
	accepted: z.number().int().nonnegative(),
	duplicates: z.number().int().nonnegative(),
	ignored: z.number().int().nonnegative(),
});

const sessionProcedure = protectedProcedure.errors(sessionErrors);

async function run<T>(work: () => Promise<T>): Promise<T> {
	try {
		return await work();
	} catch (error) {
		if (error instanceof SessionError) {
			const { code, status, data } = describeSessionError(error);
			throw new ORPCError(code, { status, data });
		}
		throw error;
	}
}

export const sessionsRouter = {
	active: sessionProcedure
		.output(sessionOutput.nullable())
		.handler(({ context }) =>
			getActiveSession(context.db, context.session.user.id),
		),

	start: sessionProcedure
		.input(
			z.object({
				id: recordId,
				subjectId: z.uuid(),
				type: z.enum(sessionType.enumValues),
				mode: z.enum(lockMode.enumValues),
				plannedMinutes: z.number().int().min(1).max(SESSION_LIMITS.maxMinutes),
				deviceId,
				timezone: z.string().min(1).max(TIMEZONE_MAX_LENGTH),
				startedAt: z.coerce.date(),
			}),
		)
		.output(sessionOutput)
		.handler(({ context, input }) =>
			run(() =>
				startSession(context.db, context.session.user.id, input, new Date()),
			),
		),

	sync: sessionProcedure
		.input(z.object({ sessionId: recordId, events: clientEventsSchema }))
		.output(syncOutput)
		.handler(({ context, input }) =>
			run(() =>
				syncEvents(context.db, context.session.user.id, input, new Date()),
			),
		),

	extend: sessionProcedure
		.input(
			z.object({
				sessionId: recordId,
				deviceId,
				eventId: recordId,
				minutes: z
					.number()
					.int()
					.min(1)
					.max(SESSION_LIMITS.maxExtensionMinutes),
			}),
		)
		.output(sessionOutput)
		.handler(({ context, input }) =>
			run(() =>
				extendSession(context.db, context.session.user.id, input, new Date()),
			),
		),

	transfer: sessionProcedure
		.input(z.object({ sessionId: recordId, deviceId, eventId: recordId }))
		.output(sessionOutput)
		.handler(({ context, input }) =>
			run(() =>
				transferSession(context.db, context.session.user.id, input, new Date()),
			),
		),

	finish: sessionProcedure
		.input(
			z.object({
				sessionId: recordId,
				deviceId,
				outcome: z.enum(sessionStatus.enumValues).exclude(["active"]),
				endedAt: z.coerce.date(),
				events: clientEventsSchema,
			}),
		)
		.output(sessionOutput)
		.handler(({ context, input }) =>
			run(() =>
				finishSession(context.db, context.session.user.id, input, new Date()),
			),
		),
};
