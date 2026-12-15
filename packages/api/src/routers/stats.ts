import { ORPCError } from "@orpc/server";
import { z } from "zod";

import { protectedProcedure } from "../index";
import { StatsError, statsErrors } from "../stats/errors";
import { STREAK_STATES } from "../stats/rules";
import { getWeek } from "../stats/service";
import { timezoneInput } from "../timezone";

const isoDate = z.iso.date();
const seconds = z.number().int().nonnegative();

const dayTotals = z.object({
	date: isoDate,
	studiedSeconds: seconds,
	deepLockSeconds: seconds,
	pages: seconds,
	sessions: seconds,
});
const weekTotals = dayTotals.omit({ date: true });

const weekOutput = z.object({
	today: isoDate,
	weekStart: isoDate,
	days: z.array(dayTotals),
	previousDays: z.array(dayTotals),
	totals: weekTotals,
	previousTotals: weekTotals,
	subjects: z.array(
		z.object({
			subjectId: z.uuid(),
			name: z.string(),
			studiedSeconds: seconds,
		}),
	),
	streak: z.object({
		current: seconds,
		state: z.enum(STREAK_STATES),
		longest: seconds,
		freezesLeft: seconds,
	}),
});

const statsProcedure = protectedProcedure.errors(statsErrors);

export const statsRouter = {
	week: statsProcedure
		.input(z.object({ timezone: timezoneInput }))
		.output(weekOutput)
		.handler(async ({ context, input }) => {
			try {
				return await getWeek(
					context.db,
					context.session.user.id,
					input.timezone,
					new Date(),
				);
			} catch (error) {
				if (error instanceof StatsError) {
					throw new ORPCError(error.code, {
						status: statsErrors[error.code].status,
					});
				}
				throw error;
			}
		}),
};
