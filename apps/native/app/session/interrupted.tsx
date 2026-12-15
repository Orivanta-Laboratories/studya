import { useQueryClient } from "@tanstack/react-query";
import { Redirect, useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import {
	GhostButton,
	Heading,
	PrimaryButton,
	RingIcon,
	Screen,
	Stat,
} from "@/components/studya/ui";
import { resumeAfterInterruption } from "@/features/session/actions";
import { finishAndShow } from "@/features/session/finish";
import { useLive } from "@/features/session/use-live";
import { minutesLabel, timeOfDay, wholeMinutes } from "@/lib/format";

export default function InterruptedScreen() {
	const router = useRouter();
	const queryClient = useQueryClient();
	const live = useLive();
	const [saving, setSaving] = useState(false);

	if (!live) return <Redirect href="/" />;
	const { session, state } = live;
	const studied = wholeMinutes(state.studiedSeconds);
	const left = wholeMinutes(state.remainingSeconds);
	const stoppedAt = session.interruptedAt ?? state.phaseSince;

	return (
		<Screen className="justify-between">
			<View className="mt-16 items-center gap-6">
				<RingIcon icon="alert" />
				<Heading
					title="Your session was interrupted"
					subtitle={`Studya stopped tracking at ${timeOfDay(stoppedAt)}. You’d studied ${minutesLabel(studied)}.`}
				/>
				<View className="flex-row gap-10">
					<Stat label="Studied" value={minutesLabel(studied)} />
					<Stat label="Left" value={minutesLabel(left)} />
				</View>
			</View>
			<View className="gap-3 pb-4">
				<PrimaryButton
					icon="play"
					label={`Resume · ${minutesLabel(left)} left`}
					onPress={() => {
						resumeAfterInterruption();
						router.replace("/session/live");
					}}
				/>
				<GhostButton
					label={
						saving ? "Saving…" : `Save ${minutesLabel(studied)} and finish`
					}
					disabled={saving}
					onPress={() => {
						setSaving(true);
						finishAndShow("completed", router, queryClient, stoppedAt).catch(
							(error: unknown) => {
								console.error("Saving the session failed", error);
								setSaving(false);
							},
						);
					}}
				/>
			</View>
		</Screen>
	);
}
