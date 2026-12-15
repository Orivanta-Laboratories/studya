import { HTTP_STATUS } from "../http";

export const statsErrors = {
	INVALID_TIMEZONE: { status: HTTP_STATUS.badRequest },
} as const;

export type StatsErrorCode = keyof typeof statsErrors;

export class StatsError extends Error {
	readonly code: StatsErrorCode;

	constructor(code: StatsErrorCode) {
		super(code);
		this.code = code;
	}
}
