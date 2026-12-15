import { ORPCError } from "@orpc/server";
import { subject } from "@studya/db/schema/study";
import { createSelectSchema } from "drizzle-orm/zod";
import { z } from "zod";

import { protectedProcedure } from "../index";
import { recordId } from "../sessions/events";
import { SubjectError, subjectErrors } from "../subjects/errors";
import { SUBJECT_RULES } from "../subjects/rules";
import { createSubject, listSubjects } from "../subjects/service";
import { timezoneInput } from "../timezone";

const subjectRow = createSelectSchema(subject);

const listedSubject = subjectRow.pick({ id: true, name: true }).extend({
	isOwn: z.boolean(),
	lastStudiedAt: z.date().nullable(),
	monthSeconds: z.number().int().nonnegative(),
});

const subjectProcedure = protectedProcedure.errors(subjectErrors);

async function run<T>(work: () => Promise<T>): Promise<T> {
	try {
		return await work();
	} catch (error) {
		if (error instanceof SubjectError) {
			throw new ORPCError(error.code, {
				status: subjectErrors[error.code].status,
			});
		}
		throw error;
	}
}

export const subjectsRouter = {
	list: subjectProcedure
		.input(z.object({ timezone: timezoneInput }))
		.output(z.array(listedSubject))
		.handler(({ context, input }) =>
			run(() =>
				listSubjects(
					context.db,
					context.session.user.id,
					input.timezone,
					new Date(),
				),
			),
		),

	create: subjectProcedure
		.input(
			z.object({
				id: recordId,
				name: z
					.string()
					.trim()
					.min(SUBJECT_RULES.minNameLength)
					.max(SUBJECT_RULES.maxNameLength),
			}),
		)
		.output(subjectRow.pick({ id: true, name: true }))
		.handler(({ context, input }) =>
			run(() => createSubject(context.db, context.session.user.id, input)),
		),
};
