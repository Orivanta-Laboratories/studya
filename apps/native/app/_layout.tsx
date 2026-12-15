import "@/global.css";
import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { HeroUINativeProvider } from "heroui-native";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";

import { AppThemeProvider } from "@/contexts/app-theme-context";
import { SessionRunner } from "@/features/session/session-runner";
import { authClient } from "@/lib/auth-client";
import { queryClient } from "@/utils/orpc";

const FULL_SCREEN = { headerShown: false } as const;
const SHEET = { headerShown: false, presentation: "modal" } as const;
const LOCKED = { headerShown: false, gestureEnabled: false } as const;

function Navigation() {
	const { data: auth, isPending } = authClient.useSession();
	if (isPending) return <View className="bg-background flex-1" />;
	const signedIn = Boolean(auth?.user);

	return (
		<>
			{signedIn ? <SessionRunner /> : null}
			<Stack screenOptions={FULL_SCREEN}>
				<Stack.Protected guard={signedIn}>
					<Stack.Screen name="(tabs)" />
					<Stack.Screen name="subject-picker" options={SHEET} />
					<Stack.Screen name="session-type" options={SHEET} />
					<Stack.Screen name="session/countdown" options={LOCKED} />
					<Stack.Screen name="session/live" options={LOCKED} />
					<Stack.Screen name="session/emergency" options={SHEET} />
					<Stack.Screen name="session/time-up" options={LOCKED} />
					<Stack.Screen name="session/interrupted" options={LOCKED} />
					<Stack.Screen name="sessions/[id]" />
				</Stack.Protected>
				<Stack.Protected guard={!signedIn}>
					<Stack.Screen name="sign-in" />
				</Stack.Protected>
			</Stack>
		</>
	);
}

export default function Layout() {
	return (
		<QueryClientProvider client={queryClient}>
			<GestureHandlerRootView style={{ flex: 1 }}>
				<KeyboardProvider>
					<AppThemeProvider>
						<HeroUINativeProvider>
							<Navigation />
						</HeroUINativeProvider>
					</AppThemeProvider>
				</KeyboardProvider>
			</GestureHandlerRootView>
		</QueryClientProvider>
	);
}
