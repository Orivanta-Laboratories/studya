import { z } from "zod";

import { HTTP_STATUS } from "../http";
import { recordId } from "./events";

const eventData = z.object({ eventId: recordId });

export const sessionErrors = {
	SESSION_NOT_FOUND: { status: HTTP_STATUS.notFound },
	SUBJECT_NOT_FOUND: { status: HTTP_STATUS.notFound },
	SESSION_ID_TAKEN: { status: HTTP_STATUS.conflict },
	SESSION_ALREADY_ACTIVE: {
		status: HTTP_STATUS.conflict,
		data: z.object({ sessionId: recordId, deviceId: z.string() }),
	},
	SESSION_FINISHED: { status: HTTP_STATUS.conflict },
	ALREADY_EXTENDED: { status: HTTP_STATUS.conflict },
	NOT_TRACKING_DEVICE: { status: HTTP_STATUS.forbidden },
	SESSION_TOO_LONG: { status: HTTP_STATUS.badRequest },
	INVALID_TIMEZONE: { status: HTTP_STATUS.badRequest },
	START_IN_FUTURE: { status: HTTP_STATUS.badRequest },
	END_IN_FUTURE: { status: HTTP_STATUS.badRequest },
	END_BEFORE_START: { status: HTTP_STATUS.badRequest },
	EVENT_IN_FUTURE: { status: HTTP_STATUS.badRequest, data: eventData },
	EVENT_BEFORE_START: { status: HTTP_STATUS.badRequest, data: eventData },
	DEEP_LOCK_CANNOT_PAUSE: { status: HTTP_STATUS.badRequest, data: eventData },
	PAUSE_LIMIT_REACHED: { status: HTTP_STATUS.badRequest, data: eventData },
	EMERGENCY_UNLOCKS_USED_UP: {
		status: HTTP_STATUS.forbidden,
		data: eventData,
	},
} as const;

export type SessionErrorCode = keyof typeof sessionErrors;

type ErrorDataArgs<C extends SessionErrorCode> =
	(typeof sessionErrors)[C] extends {
		data: infer S extends z.ZodType;
	}
		? [data: z.infer<S>]
		: [];

export class SessionError<
	C extends SessionErrorCode = SessionErrorCode,
> extends Error {
	readonly code: C;
	readonly data: ErrorDataArgs<C>[0];

	constructor(code: C, ...[data]: ErrorDataArgs<C>) {
		super(code);
		this.code = code;
		this.data = data;
	}
}

export function describeSessionError(error: SessionError) {
	const code: SessionErrorCode = error.code;
	return { code, status: sessionErrors[code].status, data: error.data };
}
