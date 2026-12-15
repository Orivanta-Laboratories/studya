import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useThemeColor } from "heroui-native";
import { Pressable, ScrollView, Text, View } from "react-native";

import {
	GhostButton,
	Heading,
	PrimaryButton,
	RingIcon,
	RoundButton,
	Screen,
	Stat,
	TextLink,
} from "@/components/studya/ui";
import {
	DURATION_STEP_MINUTES,
	MIN_DURATION_MINUTES,
	updateDraft,
	useDraft,
} from "@/features/lock-in/draft";
import { continueOnThisPhone } from "@/features/session/adopt";
import { LOCK_MODE_INFO, SESSION_TYPE_INFO } from "@/features/session/copy";
import { LOCK_MODES } from "@/features/session/model";
import { useLocalSession } from "@/features/session/store";
import { minutesLabel } from "@/lib/format";
import { orpc } from "@/utils/orpc";

function SessionInProgress() {
	const router = useRouter();
	const session = useLocalSession();
	const { data: active } = useQuery({
		...orpc.sessions.active.queryOptions(),
		enabled: session === null,
	});
	const takeOver = useMutation({
		mutationFn: continueOnThisPhone,
		onSuccess: () => router.push("/session/live"),
	});

	if (session?.ending) {
		return (
			<Banner
				title={`Saving ${session.subject.name}`}
				body="Your last session is stored on this phone and uploads as soon as you're online."
			/>
		);
	}
	if (session) {
		return (
			<Banner
				title={`${session.subject.name} is running`}
				body="Your session is still going."
				action={{
					label: "Back to session",
					onPress: () => router.push("/session/live"),
				}}
			/>
		);
	}
	if (active) {
		return (
			<Banner
				title="A session is running on another phone"
				body={
					takeOver.isError
						? "Couldn't move it here. Check your connection and try again."
						: "Continue it here and this phone keeps the time from now on."
				}
				action={{
					label: takeOver.isPending ? "Moving…" : "Continue on this phone",
					onPress: () => takeOver.mutate(active),
				}}
			/>
		);
	}
	return null;
}

function Banner({
	title,
	body,
	action,
}: {
	title: string;
	body: string;
	action?: { label: string; onPress: () => void };
}) {
	return (
		<View className="bg-surface mt-4 gap-1 rounded-2xl p-4">
			<Text className="text-foreground text-[15px] font-bold">{title}</Text>
			<Text className="text-subtle-foreground text-[13px]">{body}</Text>
			{action ? (
				<View className="mt-2 self-start">
					<TextLink label={action.label} onPress={action.onPress} />
				</View>
			) : null}
		</View>
	);
}

export default function LockInScreen() {
	const router = useRouter();
	const draft = useDraft();
	const session = useLocalSession();
	const accent = useThemeColor("accent");
	const foreground = useThemeColor("foreground");
	const { data: rules } = useQuery({
		...orpc.sessions.rules.queryOptions(),
		staleTime: Number.POSITIVE_INFINITY,
	});

	const maxMinutes = rules?.maxMinutes ?? draft.minutes;
	const modeIndex = LOCK_MODES.indexOf(draft.mode);
	const switchMode = (step: number) => {
		const next =
			LOCK_MODES[(modeIndex + step + LOCK_MODES.length) % LOCK_MODES.length];
		if (next) updateDraft({ mode: next });
	};
	const changeMinutes = (step: number) =>
		updateDraft({
			minutes: Math.min(
				maxMinutes,
				Math.max(MIN_DURATION_MINUTES, draft.minutes + step),
			),
		});

	return (
		<Screen>
			<ScrollView
				contentContainerClassName="grow pb-6"
				showsVerticalScrollIndicator={false}
			>
				<SessionInProgress />
				<View className="mt-10 items-center gap-5">
					<RingIcon icon="lock-closed" />
					<Heading
						title="Lock In"
						subtitle="Your phone goes quiet until you're done"
					/>

					<Stat label="Subject">
						<Pressable
							accessibilityRole="button"
							onPress={() => router.push("/subject-picker")}
							className="flex-row items-center gap-1.5 px-2 py-1"
						>
							<Text className="text-foreground text-2xl font-bold">
								{draft.subject?.name ?? "Pick a subject"}
							</Text>
							<Ionicons name="chevron-down" size={20} color={accent} />
						</Pressable>
					</Stat>

					<Stat label="Time">
						<View className="flex-row items-center gap-[18px]">
							<RoundButton
								icon="remove"
								label="Less time"
								disabled={draft.minutes <= MIN_DURATION_MINUTES}
								onPress={() => changeMinutes(-DURATION_STEP_MINUTES)}
							/>
							<Text className="text-foreground text-[34px] font-bold">
								{minutesLabel(draft.minutes)}
							</Text>
							<RoundButton
								icon="add"
								label="More time"
								disabled={draft.minutes >= maxMinutes}
								onPress={() => changeMinutes(DURATION_STEP_MINUTES)}
							/>
						</View>
					</Stat>

					<View className="items-center gap-1">
						<Stat label="Mode">
							<View className="flex-row items-center gap-2">
								<Pressable
									accessibilityLabel="Previous mode"
									onPress={() => switchMode(-1)}
									hitSlop={10}
								>
									<Ionicons name="chevron-back" size={20} color={foreground} />
								</Pressable>
								<Text className="text-foreground text-xl font-bold">
									{LOCK_MODE_INFO[draft.mode].title}
								</Text>
								<Pressable
									accessibilityLabel="Next mode"
									onPress={() => switchMode(1)}
									hitSlop={10}
								>
									<Ionicons
										name="chevron-forward"
										size={20}
										color={foreground}
									/>
								</Pressable>
							</View>
						</Stat>
						<Text className="text-subtle-foreground text-xs">
							{LOCK_MODE_INFO[draft.mode].description}
						</Text>
					</View>

					<GhostButton
						compact
						icon={SESSION_TYPE_INFO[draft.type].icon}
						label={`Type: ${SESSION_TYPE_INFO[draft.type].title}`}
						onPress={() => router.push("/session-type")}
					/>
				</View>
			</ScrollView>
			<View className="pb-4">
				<PrimaryButton
					icon="lock-closed"
					label="Lock in"
					disabled={!draft.subject || !rules || session !== null}
					onPress={() => router.push("/session/countdown")}
				/>
			</View>
		</Screen>
	);
}
