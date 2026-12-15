import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { useThemeColor } from "heroui-native";

const TAB_ICON_SIZE = 24;

export default function TabLayout() {
	const accent = useThemeColor("accent");
	const muted = useThemeColor("muted");
	const background = useThemeColor("background");
	const separator = useThemeColor("separator");

	return (
		<Tabs
			screenOptions={{
				headerShown: false,
				tabBarActiveTintColor: accent,
				tabBarInactiveTintColor: muted,
				tabBarStyle: {
					backgroundColor: background,
					borderTopColor: separator,
				},
			}}
		>
			<Tabs.Screen
				name="index"
				options={{
					title: "Lock in",
					tabBarIcon: ({ color }) => (
						<Ionicons name="lock-closed" size={TAB_ICON_SIZE} color={color} />
					),
				}}
			/>
			<Tabs.Screen
				name="you"
				options={{
					title: "You",
					tabBarIcon: ({ color }) => (
						<Ionicons name="person" size={TAB_ICON_SIZE} color={color} />
					),
				}}
			/>
		</Tabs>
	);
}
