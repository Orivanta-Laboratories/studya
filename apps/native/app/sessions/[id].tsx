import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useThemeColor } from "heroui-native";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { z } from "zod";

import {
	Heading,
	Notice,
	PrimaryButton,
	RingIcon,
	RoundButton,
	Screen,
	Stat,
} from "@/components/studya/ui";
import {
	LOCK_MODE_INFO,
	SESSION_TYPE_INFO,
	STATUS_LABEL,
} from "@/features/session/copy";
import { dayAndTime, duration, minutesLabel, pace } from "@/lib/format";
import { orpc } from "@/utils/orpc";

const paramsSchema = z.object({
	id: z.string(),
	saved: z.literal("1").optional(),
});

export default function SessionDetailScreen() {
	const router = useRouter();
	const accent = useThemeColor("accent");
	const params = paramsSchema.safeParse(useLocalSearchParams());
	const id = params.success ? params.data.id : "";
	const saved = params.success && params.data.saved === "1";
	const detail = useQuery({
		...orpc.sessions.get.queryOptions({ input: { id } }),
		enabled: params.success,
	});

	const close = () =>
		router.canGoBack() ? router.back() : router.replace("/");

	if (!params.success || detail.isError) {
		return (
			<Screen className="justify-center gap-4">
				<Notice message="This session couldn’t be loaded." />
				<PrimaryButton label="Back" onPress={close} />
			</Screen>
		);
	}
	if (!detail.data) {
		return (
			<Screen className="items-center justify-center">
				<ActivityIndicator color={accent} />
			</Screen>
		);
	}

	const { session, subject, events, personalBest } = detail.data;
	const countOf = (kind: (typeof events)[number]["kind"]) =>
		events.filter((event) => event.kind === kind).length;
	const pagePace = pace(session.studiedSeconds, session.pages);

	return (
		<Screen>
			<View className="flex-row py-3">
				<RoundButton icon="close" label="Close" onPress={close} />
			</View>
			<ScrollView contentContainerClassName="items-center gap-5 pb-8">
				<RingIcon icon={saved ? "checkmark" : "time-outline"} />
				<Heading
					title={saved ? "Session saved" : subject.name}
					subtitle={
						saved
							? subject.name
							: `${dayAndTime(session.startedAt)} · ${LOCK_MODE_INFO[session.mode].title}`
					}
				/>
				{personalBest ? (
					<View className="border-accent flex-row items-center gap-1.5 rounded-full border-[1.5px] px-3 py-1">
						<Ionicons name="trophy" size={14} color={accent} />
						<Text className="text-accent text-[13px] font-bold">
							New PR · {SESSION_TYPE_INFO[session.type].title}
						</Text>
					</View>
				) : null}
				<View className="flex-row flex-wrap justify-center gap-x-10 gap-y-5">
					<Stat label="Time" value={duration(session.studiedSeconds)} />
					<Stat
						label="Pace"
						value={pagePace ?? "–"}
						suffix={pagePace ? "/page" : undefined}
					/>
					<Stat label="Pages" value={String(session.pages)} />
					<Stat
						label="Planned"
						value={minutesLabel(
							session.plannedMinutes + session.extendedMinutes,
						)}
					/>
				</View>
				<View className="flex-row flex-wrap justify-center gap-x-10 gap-y-5">
					<Stat label="Type" value={SESSION_TYPE_INFO[session.type].title} />
					<Stat label="Result" value={STATUS_LABEL[session.status]} />
				</View>
				<View className="flex-row flex-wrap justify-center gap-x-8 gap-y-4">
					{session.mode === "flow" ? (
						<>
							<Stat label="Pauses" value={String(countOf("pause"))} />
							<Stat label="Breaks" value={String(countOf("break_start"))} />
						</>
					) : (
						<Stat
							label="Apps Opened"
							value={String(countOf("blocked_app_opened"))}
						/>
					)}
					<Stat label="Interruptions" value={String(countOf("interrupted"))} />
				</View>
			</ScrollView>
			{saved ? (
				<View className="pb-4">
					<PrimaryButton label="Done" onPress={() => router.replace("/")} />
				</View>
			) : null}
		</Screen>
	);
}
