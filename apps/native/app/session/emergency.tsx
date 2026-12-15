import { Ionicons } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Redirect, useRouter } from "expo-router";
import { useThemeColor } from "heroui-native";
import { type ComponentProps, useState } from "react";
import { Text, View } from "react-native";

import { GhostButton, PrimaryButton, Screen } from "@/components/studya/ui";
import { recordEvent } from "@/features/session/actions";
import { finishAndShow } from "@/features/session/finish";
import { useLive } from "@/features/session/use-live";
import { days, wholeMinutes } from "@/lib/format";
import { currentTimezone } from "@/lib/timezone";
import { orpc } from "@/utils/orpc";

function Consequence({
	icon,
	title,
	body,
}: {
	icon: ComponentProps<typeof Ionicons>["name"];
	title: string;
	body: string;
}) {
	const accent = useThemeColor("accent");
	return (
		<View className="bg-surface flex-row gap-3 rounded-2xl p-4">
			<Ionicons name={icon} size={22} color={accent} />
			<View className="flex-1">
				<Text className="text-foreground text-[15px] font-bold">{title}</Text>
				<Text className="text-subtle-foreground text-[13px]">{body}</Text>
			</View>
		</View>
	);
}

export default function EmergencyUnlockScreen() {
	const router = useRouter();
	const queryClient = useQueryClient();
	const live = useLive();
	const [ending, setEnding] = useState(false);
	const timezone = currentTimezone();
	const allowance = useQuery(
		orpc.sessions.emergencyAllowance.queryOptions({ input: { timezone } }),
	);
	const week = useQuery(orpc.stats.week.queryOptions({ input: { timezone } }));

	if (!live) return <Redirect href="/" />;
	const minutesIn = wholeMinutes(live.state.studiedSeconds);
	const streak = week.data?.streak.current ?? 0;
	const left = allowance.data?.left;
	const usedUp = left === 0;

	const unlock = () => {
		setEnding(true);
		recordEvent("emergency_unlock");
		finishAndShow("ended_early", router, queryClient).catch(
			(error: unknown) => {
				console.error("Emergency unlock failed", error);
				setEnding(false);
			},
		);
	};

	return (
		<Screen className="justify-between pt-8">
			<View className="gap-4">
				<Text className="text-foreground text-[28px] font-bold">
					Unlock early?
				</Text>
				<Text className="text-subtle-foreground text-[15px]">
					You’re {minutesIn} minutes into Deep Lock. Unlocking now ends the
					session.
				</Text>
				<Consequence
					icon="flame-outline"
					title={
						streak > 0
							? `Your ${days(streak)} streak breaks`
							: "No streak today"
					}
					body="Streaks only count finished Deep Lock sessions."
				/>
				{allowance.data ? (
					<Consequence
						icon="key-outline"
						title={
							usedUp
								? "No emergency unlocks left"
								: `${allowance.data.left} emergency unlock${allowance.data.left === 1 ? "" : "s"} left`
						}
						body={`You get ${allowance.data.perWeek} per week. Resets Monday.`}
					/>
				) : null}
			</View>
			<View className="gap-3 pb-4">
				<PrimaryButton
					icon="lock-closed"
					label="Keep studying"
					onPress={() => router.back()}
				/>
				<GhostButton
					label={ending ? "Ending…" : "Unlock and end session"}
					disabled={usedUp || ending}
					onPress={unlock}
				/>
			</View>
		</Screen>
	);
}
