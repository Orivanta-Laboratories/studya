import { ORPCError } from "@orpc/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Redirect, useRouter } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import {
	GhostButton,
	Heading,
	PrimaryButton,
	RingIcon,
	Screen,
	Stat,
	TextLink,
} from "@/components/studya/ui";
import { finishAndShow } from "@/features/session/finish";
import type { LocalSession } from "@/features/session/model";
import { updateLocalSession } from "@/features/session/store";
import { flushSession } from "@/features/session/sync";
import { useLive } from "@/features/session/use-live";
import { duration, minutesLabel, pace, wholeMinutes } from "@/lib/format";
import { uuidv7 } from "@/lib/ids";
import { client } from "@/utils/orpc";

const EXTENSION_CHOICES = [10, 20, 30] as const;

async function extend(session: LocalSession, minutes: number) {
	await flushSession();
	const updated = await client.sessions.extend({
		sessionId: session.id,
		deviceId: session.deviceId,
		eventId: uuidv7(),
		minutes,
	});
	updateLocalSession((current) => ({
		...current,
		extendedMinutes: updated.extendedMinutes,
	}));
}

export default function TimeUpScreen() {
	const router = useRouter();
	const queryClient = useQueryClient();
	const live = useLive();
	const [saving, setSaving] = useState(false);
	const extension = useMutation({
		mutationFn: ({
			session,
			minutes,
		}: {
			session: LocalSession;
			minutes: number;
		}) => extend(session, minutes),
		onSuccess: () => router.replace("/session/live"),
	});

	if (!live) return <Redirect href="/" />;
	const { session, state } = live;
	const room = session.rules.maxMinutes - session.plannedMinutes;
	const choices =
		session.extendedMinutes > 0
			? []
			: EXTENSION_CHOICES.filter(
					(minutes) =>
						minutes <= session.rules.maxExtensionMinutes && minutes <= room,
				);
	const pagePace = pace(state.studiedSeconds, state.pages);

	const finish = (outcome: "completed" | "discarded") => {
		setSaving(true);
		finishAndShow(outcome, router, queryClient).catch((error: unknown) => {
			console.error("Saving the session failed", error);
			setSaving(false);
		});
	};

	const extensionError = extension.error
		? extension.error instanceof ORPCError
			? "This session can't be extended."
			: "You need a connection to add time."
		: null;

	return (
		<Screen className="justify-between">
			<View className="mt-14 items-center gap-5">
				<RingIcon icon="checkmark" />
				<Text className="text-accent text-xs font-bold tracking-[2px]">
					SESSION COMPLETE
				</Text>
				<Heading
					title="Time’s up!"
					subtitle={`${wholeMinutes(state.studiedSeconds)} minutes of ${session.subject.name}.`}
				/>
				<View className="flex-row flex-wrap justify-center gap-x-10 gap-y-4">
					<Stat label="Time" value={duration(state.studiedSeconds)} />
					<Stat label="Pages" value={String(state.pages)} />
					<Stat label="Pace" value={pagePace ?? "–"} />
				</View>
				{choices.length > 0 ? (
					<View className="items-center gap-2">
						<Text className="text-subtle-foreground text-[13px]">
							In the zone? Add time once.
						</Text>
						<View className="flex-row gap-2">
							{choices.map((minutes) => (
								<GhostButton
									key={minutes}
									compact
									label={`+${minutesLabel(minutes)}`}
									disabled={extension.isPending}
									onPress={() => extension.mutate({ session, minutes })}
								/>
							))}
						</View>
						{extensionError ? (
							<Text className="text-danger text-[13px]">{extensionError}</Text>
						) : null}
					</View>
				) : null}
			</View>
			<View className="items-center gap-4 pb-4">
				<View className="self-stretch">
					<PrimaryButton
						icon="checkmark"
						label="Save session"
						loading={saving}
						onPress={() => finish("completed")}
					/>
				</View>
				<TextLink
					tone="foreground"
					label="Discard"
					onPress={() => finish("discarded")}
				/>
			</View>
		</Screen>
	);
}
