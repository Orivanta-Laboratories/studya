import { ORPCError } from "@orpc/server";
import {
	lockMode,
	SESSION_LIMITS,
	sessionStatus,
	sessionType,
	studySession,
	subject,
} from "@studya/db/schema/study";
import { createSelectSchema } from "drizzle-orm/zod";
import { z } from "zod";

import { protectedProcedure, publicProcedure } from "../index";
import {
	describeSessionError,
	SessionError,
	sessionErrors,
} from "../sessions/errors";
import {
	clientEventsSchema,
	deviceId,
	recordId,
	sessionEventSchema,
} from "../sessions/events";
import {
	EMERGENCY_UNLOCK_RULES,
	FLOW_RULES,
	SESSION_RULES,
} from "../sessions/rules";
import {
	extendSession,
	finishSession,
	getActiveSession,
	getEmergencyAllowance,
	getSessionDetail,
	HISTORY_LIMITS,
	listSessions,
	startSession,
	syncEvents,
	transferSession,
} from "../sessions/service";
import { timezoneInput } from "../timezone";

const sessionOutput = createSelectSchema(studySession);
const sessionSubject = createSelectSchema(subject).pick({
	id: true,
	name: true,
});
const sessionWithSubject = z.object({
	session: sessionOutput,
	subject: sessionSubject,
});
const historyCursor = z.object({ startedAt: z.coerce.date(), id: recordId });
const count = z.number().int().nonnegative();

const rulesOutput = z.object({
	maxMinutes: z.number().int(),
	maxExtensionMinutes: z.number().int(),
	streakMinSeconds: z.number().int(),
	flow: z.object({
		maxPauses: z.number().int(),
		pauseAutoResumeMinutes: z.number().int(),
		breakMinutes: z.number().int(),
	}),
	emergencyUnlocksPerWeek: z.number().int(),
});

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
	rules: publicProcedure.output(rulesOutput).handler(() => ({
		maxMinutes: SESSION_LIMITS.maxMinutes,
		maxExtensionMinutes: SESSION_LIMITS.maxExtensionMinutes,
		streakMinSeconds: SESSION_RULES.streakMinSeconds,
		flow: FLOW_RULES,
		emergencyUnlocksPerWeek: EMERGENCY_UNLOCK_RULES.perWeek,
	})),

	get: sessionProcedure
		.input(z.object({ id: recordId }))
		.output(
			sessionWithSubject.extend({
				events: z.array(sessionEventSchema),
				personalBest: z.boolean(),
			}),
		)
		.handler(({ context, input }) =>
			run(() =>
				getSessionDetail(context.db, context.session.user.id, input.id),
			),
		),

	history: sessionProcedure
		.input(
			z.object({
				cursor: historyCursor.nullable().default(null),
				limit: z
					.number()
					.int()
					.min(1)
					.max(HISTORY_LIMITS.maxPageSize)
					.default(HISTORY_LIMITS.defaultPageSize),
			}),
		)
		.output(
			z.object({
				items: z.array(sessionWithSubject),
				nextCursor: historyCursor.nullable(),
			}),
		)
		.handler(({ context, input }) =>
			listSessions(context.db, context.session.user.id, input),
		),

	emergencyAllowance: sessionProcedure
		.input(z.object({ timezone: timezoneInput }))
		.output(
			z.object({
				perWeek: count,
				used: count,
				left: count,
				resetsOn: z.iso.date(),
			}),
		)
		.handler(({ context, input }) =>
			run(() =>
				getEmergencyAllowance(
					context.db,
					context.session.user.id,
					input.timezone,
					new Date(),
				),
			),
		),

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
				timezone: timezoneInput,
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
