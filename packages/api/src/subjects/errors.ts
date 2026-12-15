import { HTTP_STATUS } from "../http";

export const subjectErrors = {
	SUBJECT_NAME_TAKEN: { status: HTTP_STATUS.conflict },
	SUBJECT_ID_TAKEN: { status: HTTP_STATUS.conflict },
	INVALID_TIMEZONE: { status: HTTP_STATUS.badRequest },
} as const;

export type SubjectErrorCode = keyof typeof subjectErrors;

export class SubjectError extends Error {
	readonly code: SubjectErrorCode;

	constructor(code: SubjectErrorCode) {
		super(code);
		this.code = code;
	}
}
