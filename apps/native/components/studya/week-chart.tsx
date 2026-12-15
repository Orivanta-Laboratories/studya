import { useThemeColor } from "heroui-native";
import { Text, View } from "react-native";
import Svg, { Polyline } from "react-native-svg";

import { weekdayInitial } from "@/lib/dates";

const WIDTH = 220;
const HEIGHT = 70;
const PADDING = 4;
const STROKE = 2.5;
const DASH = "5 4";

type Day = { date: string; studiedSeconds: number };

function points(days: ReadonlyArray<Day>, max: number): string {
	const step = (WIDTH - PADDING * 2) / Math.max(1, days.length - 1);
	return days
		.map((day, index) => {
			const x = PADDING + index * step;
			const y =
				HEIGHT - PADDING - (day.studiedSeconds / max) * (HEIGHT - PADDING * 2);
			return `${x},${y}`;
		})
		.join(" ");
}

export function WeekChart({
	thisWeek,
	lastWeek,
}: {
	thisWeek: ReadonlyArray<Day>;
	lastWeek: ReadonlyArray<Day>;
}) {
	const accent = useThemeColor("accent");
	const foreground = useThemeColor("foreground");
	const max = Math.max(
		1,
		...thisWeek.map((day) => day.studiedSeconds),
		...lastWeek.map((day) => day.studiedSeconds),
	);

	return (
		<View className="items-center gap-1">
			<View className="flex-row items-start gap-3">
				<Svg width={WIDTH} height={HEIGHT}>
					<Polyline
						points={points(lastWeek, max)}
						fill="none"
						stroke={foreground}
						strokeWidth={STROKE}
						strokeDasharray={DASH}
						strokeLinejoin="round"
					/>
					<Polyline
						points={points(thisWeek, max)}
						fill="none"
						stroke={accent}
						strokeWidth={STROKE}
						strokeLinejoin="round"
						strokeLinecap="round"
					/>
				</Svg>
				<View>
					<Text className="text-foreground text-[10px]">- - Last week</Text>
					<Text className="text-accent text-[10px]">— This week</Text>
				</View>
			</View>
			<View className="flex-row justify-between" style={{ width: WIDTH }}>
				{thisWeek.map((day) => (
					<Text key={day.date} className="text-muted text-[10px]">
						{weekdayInitial(day.date)}
					</Text>
				))}
			</View>
			<Text className="text-subtle-foreground text-[11px] font-medium">
				Hours vs Days
			</Text>
		</View>
	);
}
