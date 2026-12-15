import type { Database } from "@studya/db";
import {
	dailyStat,
	streak,
	studySession,
	subject,
} from "@studya/db/schema/study";
import { and, desc, eq, gte, inArray, lt, sql, sum } from "drizzle-orm";

import { COUNTED_STATUSES } from "../sessions/rules";
import {
	addDays,
	DAYS_PER_WEEK,
	isValidTimezone,
	localDate,
	startOfLocalWeek,
	weekDays,
} from "../time";
import { StatsError } from "./errors";
import { fillWeek, streakStatus, sumWeek } from "./rules";

export const WEEK_RULES = {
	topSubjects: 3,
} as const;

export async function getWeek(
	db: Database,
	userId: string,
	timezone: string,
	now: Date,
) {
	if (!isValidTimezone(timezone)) throw new StatsError("INVALID_TIMEZONE");
	const today = localDate(now, timezone);
	const weekStart = startOfLocalWeek(now, timezone);
	const nextWeekStart = addDays(weekStart, DAYS_PER_WEEK);
	const previousWeekStart = addDays(weekStart, -DAYS_PER_WEEK);

	const dayRows = await db
		.select({
			date: dailyStat.localDate,
			studiedSeconds: dailyStat.studiedSeconds,
			deepLockSeconds: dailyStat.deepLockSeconds,
			pages: dailyStat.pages,
			sessions: dailyStat.sessions,
		})
		.from(dailyStat)
		.where(
			and(
				eq(dailyStat.userId, userId),
				gte(dailyStat.localDate, previousWeekStart),
				lt(dailyStat.localDate, nextWeekStart),
			),
		);

	const days = fillWeek(weekDays(weekStart), dayRows);
	const previousDays = fillWeek(weekDays(previousWeekStart), dayRows);

	const localStartDay = sql`(${studySession.startedAt} at time zone ${studySession.timezone})::date`;
	const studied = sum(studySession.studiedSeconds).mapWith(Number);
	const subjects = await db
		.select({
			subjectId: subject.id,
			name: subject.name,
			studiedSeconds: studied,
		})
		.from(studySession)
		.innerJoin(subject, eq(subject.id, studySession.subjectId))
		.where(
			and(
				eq(studySession.userId, userId),
				inArray(studySession.status, COUNTED_STATUSES),
				gte(localStartDay, sql`${weekStart}::date`),
				lt(localStartDay, sql`${nextWeekStart}::date`),
			),
		)
		.groupBy(subject.id, subject.name)
		.orderBy(desc(studied))
		.limit(WEEK_RULES.topSubjects);

	const [saved] = await db
		.select()
		.from(streak)
		.where(eq(streak.userId, userId))
		.limit(1);
	const status = streakStatus(
		{
			current: saved?.current ?? 0,
			lastCountedDate: saved?.lastCountedDate ?? null,
		},
		today,
	);

	return {
		today,
		weekStart,
		days,
		previousDays,
		totals: sumWeek(days),
		previousTotals: sumWeek(previousDays),
		subjects: subjects.map((row) => ({
			...row,
			studiedSeconds: row.studiedSeconds ?? 0,
		})),
		streak: {
			...status,
			longest: saved?.longest ?? 0,
			freezesLeft: saved?.freezesLeft ?? 0,
		},
	};
}
