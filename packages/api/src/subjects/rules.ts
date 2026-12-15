export const SUBJECT_RULES = {
	minNameLength: 1,
	maxNameLength: 60,
} as const;

const WHITESPACE_RUN = /\s+/g;

export function normalizeSubjectName(name: string): string {
	return name.trim().replace(WHITESPACE_RUN, " ");
}
