import {
	useInfiniteQuery,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useThemeColor } from "heroui-native";
import {
	ActivityIndicator,
	FlatList,
	Pressable,
	Text,
	View,
} from "react-native";

import { Notice, Screen, Stat, TextLink } from "@/components/studya/ui";
import { WeekChart } from "@/components/studya/week-chart";
import { LOCK_MODE_INFO } from "@/features/session/copy";
import { authClient } from "@/lib/auth-client";
import { isoWeekNumber } from "@/lib/dates";
import { dayAndTime, days, duration } from "@/lib/format";
import { currentTimezone } from "@/lib/timezone";
import { orpc } from "@/utils/orpc";

const ROW_HEIGHT = 64;
const INITIALS = 2;

function initials(name: string): string {
	return name
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, INITIALS)
		.map((part) => part[0]?.toUpperCase() ?? "")
		.join("");
}

function WeekHeader() {
	const timezone = currentTimezone();
	const { data: auth } = authClient.useSession();
	const week = useQuery(orpc.stats.week.queryOptions({ input: { timezone } }));
	const accent = useThemeColor("accent");
	const name = auth?.user.name ?? "";

	return (
		<View className="items-center gap-3 pt-10 pb-6">
			<View className="border-accent bg-surface-tertiary size-[72px] items-center justify-center rounded-full border-2">
				<Text className="text-foreground text-[25px] font-semibold">
					{initials(name)}
				</Text>
			</View>
			<View className="items-center">
				<Text className="text-foreground text-[26px] font-bold">{name}</Text>
				<Text className="text-foreground text-[13px] font-medium">
					My week in study
					{week.data ? ` · Week ${isoWeekNumber(week.data.weekStart)}` : ""}
				</Text>
			</View>
			{week.isPending ? (
				<ActivityIndicator color={accent} />
			) : week.isError ? (
				<Notice message="Couldn’t load your week." />
			) : (
				<>
					{week.data.subjects.length > 0 ? (
						<Stat label="Subjects">
							<Text className="text-foreground text-center text-sm font-bold">
								{week.data.subjects.map((subject) => subject.name).join(" · ")}
							</Text>
						</Stat>
					) : null}
					<Stat
						label="Time"
						value={duration(week.data.totals.studiedSeconds)}
					/>
					<View className="flex-row gap-10">
						<Stat label="Sessions" value={String(week.data.totals.sessions)} />
						<Stat label="Pages" value={String(week.data.totals.pages)} />
					</View>
					<Stat label="Streak" value={days(week.data.streak.current)}>
						{week.data.streak.state === "at_risk" ? (
							<Text className="text-accent text-xs font-semibold">
								Lock in today to keep it
							</Text>
						) : null}
					</Stat>
					<WeekChart
						thisWeek={week.data.days}
						lastWeek={week.data.previousDays}
					/>
				</>
			)}
			<Text className="text-muted mt-4 self-start text-xs font-semibold uppercase">
				Recent sessions
			</Text>
		</View>
	);
}

export default function YouScreen() {
	const router = useRouter();
	const queryClient = useQueryClient();
	const accent = useThemeColor("accent");
	const history = useInfiniteQuery(
		orpc.sessions.history.infiniteOptions({
			input: (cursor) => ({ cursor }),
			initialPageParam: null as { startedAt: Date; id: string } | null,
			getNextPageParam: (page) => page.nextCursor,
		}),
	);
	const items = history.data?.pages.flatMap((page) => page.items) ?? [];

	return (
		<Screen>
			<FlatList
				data={items}
				keyExtractor={(item) => item.session.id}
				ListHeaderComponent={WeekHeader}
				onEndReached={() => {
					if (history.hasNextPage && !history.isFetchingNextPage) {
						history.fetchNextPage().catch((error: unknown) => {
							console.error("Loading more sessions failed", error);
						});
					}
				}}
				renderItem={({ item }) => (
					<Pressable
						accessibilityRole="button"
						onPress={() =>
							router.push({
								pathname: "/sessions/[id]",
								params: { id: item.session.id },
							})
						}
						style={{ height: ROW_HEIGHT }}
						className="border-separator active:bg-surface flex-row items-center justify-between border-b"
					>
						<View className="flex-1">
							<Text className="text-foreground text-base font-semibold">
								{item.subject.name}
							</Text>
							<Text className="text-muted text-[13px]">
								{dayAndTime(item.session.startedAt)} ·{" "}
								{LOCK_MODE_INFO[item.session.mode].title}
							</Text>
						</View>
						<Text className="text-foreground text-base font-bold">
							{duration(item.session.studiedSeconds)}
						</Text>
					</Pressable>
				)}
				ListEmptyComponent={
					history.isPending ? (
						<ActivityIndicator color={accent} />
					) : (
						<Text className="text-subtle-foreground text-center text-sm">
							{history.isError
								? "Couldn't load your sessions."
								: "No sessions yet. Lock in to start your first."}
						</Text>
					)
				}
				ListFooterComponent={
					<View className="items-center gap-4 py-8">
						{history.isFetchingNextPage ? (
							<ActivityIndicator color={accent} />
						) : null}
						<TextLink
							tone="foreground"
							label="Sign out"
							onPress={() => {
								authClient
									.signOut()
									.then(() => queryClient.clear())
									.catch((error: unknown) => {
										console.error("Signing out failed", error);
									});
							}}
						/>
					</View>
				}
			/>
		</Screen>
	);
}
