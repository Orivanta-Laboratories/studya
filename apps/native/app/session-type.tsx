import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { cn, useThemeColor } from "heroui-native";
import { FlatList, Pressable, Text, View } from "react-native";

import { Screen } from "@/components/studya/ui";
import { chooseType, useDraft } from "@/features/lock-in/draft";
import { SESSION_TYPE_INFO } from "@/features/session/copy";
import { SESSION_TYPES } from "@/features/session/model";
import { minutesLabel } from "@/lib/format";

const ROW_HEIGHT = 76;

export default function SessionTypeScreen() {
	const router = useRouter();
	const draft = useDraft();
	const accent = useThemeColor("accent");
	const muted = useThemeColor("muted");

	return (
		<Screen className="pt-4">
			<View className="flex-row items-center justify-between py-3">
				<Text className="text-foreground text-[22px] font-bold">
					Session type
				</Text>
				<Pressable
					accessibilityLabel="Close"
					onPress={() => router.back()}
					hitSlop={10}
				>
					<Ionicons name="close" size={26} color={muted} />
				</Pressable>
			</View>
			<Text className="text-foreground text-lg font-bold">
				What kind of session?
			</Text>
			<Text className="text-subtle-foreground mb-3 text-[13px]">
				Like a run vs. a race. Each type has its own records.
			</Text>
			<FlatList
				data={SESSION_TYPES}
				keyExtractor={(type) => type}
				getItemLayout={(_, index) => ({
					length: ROW_HEIGHT,
					offset: ROW_HEIGHT * index,
					index,
				})}
				renderItem={({ item: type }) => {
					const info = SESSION_TYPE_INFO[type];
					const selected = draft.type === type;
					return (
						<Pressable
							accessibilityRole="button"
							accessibilityState={{ selected }}
							onPress={() => {
								chooseType(type);
								router.back();
							}}
							style={{ height: ROW_HEIGHT }}
							className="border-separator flex-row items-center gap-3 border-b"
						>
							<View
								className={cn(
									"size-11 items-center justify-center rounded-full border-[1.5px]",
									selected ? "border-accent" : "border-border",
								)}
							>
								<Ionicons
									name={info.icon}
									size={20}
									color={selected ? accent : muted}
								/>
							</View>
							<View className="flex-1">
								<Text className="text-foreground text-base font-semibold">
									{info.title}
								</Text>
								<Text className="text-muted text-[13px]">
									{info.description}
								</Text>
							</View>
							<Text className="text-subtle-foreground text-[13px] font-semibold">
								{info.defaultMinutes === null
									? "Any"
									: minutesLabel(info.defaultMinutes)}
							</Text>
						</Pressable>
					);
				}}
			/>
		</Screen>
	);
}
