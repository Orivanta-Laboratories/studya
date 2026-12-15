import { DrizzleQueryError } from "drizzle-orm/errors";
import { DatabaseError } from "pg";

const PG_UNIQUE_VIOLATION = "23505";

export function isUniqueViolation(error: unknown, constraint: string): boolean {
	return (
		error instanceof DrizzleQueryError &&
		error.cause instanceof DatabaseError &&
		error.cause.code === PG_UNIQUE_VIOLATION &&
		error.cause.constraint === constraint
	);
}
