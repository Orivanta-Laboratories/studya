import type { Database } from "@studya/db";
import { isUniqueViolation } from "@studya/db/errors";
import { studySession, subject } from "@studya/db/schema/study";
import {
	and,
	eq,
	inArray,
	isNull,
	max,
	or,
	type SQL,
	sql,
	sum,
} from "drizzle-orm";

import { COUNTED_STATUSES } from "../sessions/rules";
import { isValidTimezone, startOfLocalMonth } from "../time";
import { SubjectError } from "./errors";
import { normalizeSubjectName } from "./rules";

const SUBJECT_NAME_INDEXES = [
	"subject_shared_name_uq",
	"subject_owner_name_uq",
] as const;
const SUBJECT_PRIMARY_KEY = "subject_pkey";

function visibleTo(userId: string): SQL | undefined {
	return or(isNull(subject.ownerId), eq(subject.ownerId, userId));
}

export async function listSubjects(
	db: Database,
	userId: string,
	timezone: string,
	now: Date,
) {
	if (!isValidTimezone(timezone)) throw new SubjectError("INVALID_TIMEZONE");
	const monthStart = startOfLocalMonth(now, timezone);
	const localStartDay = sql`(${studySession.startedAt} at time zone ${studySession.timezone})::date`;

	const usage = db
		.select({
			subjectId: studySession.subjectId,
			lastStudiedAt: max(studySession.startedAt).as("last_studied_at"),
			monthSeconds: sum(
				sql`case when ${localStartDay} >= ${monthStart}::date then ${studySession.studiedSeconds} else 0 end`,
			)
				.mapWith(Number)
				.as("month_seconds"),
		})
		.from(studySession)
		.where(
			and(
				eq(studySession.userId, userId),
				inArray(studySession.status, COUNTED_STATUSES),
			),
		)
		.groupBy(studySession.subjectId)
		.as("usage");

	const rows = await db
		.select({
			id: subject.id,
			name: subject.name,
			ownerId: subject.ownerId,
			lastStudiedAt: usage.lastStudiedAt,
			monthSeconds: usage.monthSeconds,
		})
		.from(subject)
		.leftJoin(usage, eq(usage.subjectId, subject.id))
		.where(visibleTo(userId))
		.orderBy(subject.name);

	return rows.map((row) => ({
		id: row.id,
		name: row.name,
		isOwn: row.ownerId !== null,
		lastStudiedAt: row.lastStudiedAt,
		monthSeconds: row.monthSeconds ?? 0,
	}));
}

async function findByName(db: Database, userId: string, name: string) {
	const [row] = await db
		.select()
		.from(subject)
		.where(and(visibleTo(userId), sql`lower(${subject.name}) = lower(${name})`))
		.limit(1);
	return row ?? null;
}

export async function createSubject(
	db: Database,
	userId: string,
	input: { id: string; name: string },
) {
	const name = normalizeSubjectName(input.name);
	const [existing] = await db
		.select()
		.from(subject)
		.where(eq(subject.id, input.id))
		.limit(1);
	if (existing) {
		if (existing.ownerId !== userId) throw new SubjectError("SUBJECT_ID_TAKEN");
		return existing;
	}
	if (await findByName(db, userId, name)) {
		throw new SubjectError("SUBJECT_NAME_TAKEN");
	}

	try {
		const [row] = await db
			.insert(subject)
			.values({ id: input.id, name, ownerId: userId })
			.returning();
		if (!row) throw new SubjectError("SUBJECT_ID_TAKEN");
		return row;
	} catch (error) {
		if (SUBJECT_NAME_INDEXES.some((index) => isUniqueViolation(error, index))) {
			throw new SubjectError("SUBJECT_NAME_TAKEN");
		}
		if (isUniqueViolation(error, SUBJECT_PRIMARY_KEY)) {
			throw new SubjectError("SUBJECT_ID_TAKEN");
		}
		throw error;
	}
}
