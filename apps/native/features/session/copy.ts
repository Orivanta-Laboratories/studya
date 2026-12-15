import type { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";

import type { LockMode, SessionStatus, SessionType } from "./model";

type IconName = ComponentProps<typeof Ionicons>["name"];

export const SESSION_TYPE_INFO = {
	sprint: {
		title: "Sprint",
		description: "Short and sharp. Great for warm-ups.",
		defaultMinutes: 25,
		icon: "flash-outline",
	},
	deep_work: {
		title: "Deep Work",
		description: "The classic Deep Lock. Counts for streaks.",
		defaultMinutes: 90,
		icon: "lock-closed-outline",
	},
	marathon: {
		title: "Marathon",
		description: "3 hours or more. Breaks are timed.",
		defaultMinutes: 180,
		icon: "trail-sign-outline",
	},
	exam_cram: {
		title: "Exam Cram",
		description: "Everything muted before an exam.",
		defaultMinutes: null,
		icon: "school-outline",
	},
	recall: {
		title: "Recall",
		description: "Flashcards and quizzes from your notes.",
		defaultMinutes: 20,
		icon: "bulb-outline",
	},
	group_room: {
		title: "Group Room",
		description: "Lock in live with your group.",
		defaultMinutes: null,
		icon: "people-outline",
	},
} as const satisfies Record<
	SessionType,
	{
		title: string;
		description: string;
		defaultMinutes: number | null;
		icon: IconName;
	}
>;

export const LOCK_MODE_INFO = {
	deep_lock: {
		title: "Deep Lock",
		description: "No exits until the timer ends",
		live: "Locked in · Deep Lock",
	},
	flow: {
		title: "Flow",
		description: "Pauses and short breaks allowed",
		live: "Locked in · Flow",
	},
} as const satisfies Record<
	LockMode,
	{ title: string; description: string; live: string }
>;

export const STATUS_LABEL = {
	active: "In progress",
	completed: "Completed",
	ended_early: "Ended early",
	discarded: "Discarded",
} as const satisfies Record<SessionStatus, string>;
