import { MS_PER_SECOND } from "@studya/api/time";
import { useQueryClient } from "@tanstack/react-query";
import { Redirect, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";

import {
	GhostButton,
	Heading,
	Notice,
	PrimaryButton,
	ProgressBar,
	RingIcon,
	RoundButton,
	Screen,
	Stat,
	TextLink,
} from "@/components/studya/ui";
import { logPage, recordEvent } from "@/features/session/actions";
import { LOCK_MODE_INFO } from "@/features/session/copy";
import { finishAndShow } from "@/features/session/finish";
import type { LiveState } from "@/features/session/live-state";
import type { LocalSession } from "@/features/session/model";
import { replaceLocalSession } from "@/features/session/store";
import { useLive } from "@/features/session/use-live";
import { clock, duration, pace, timeOfDay } from "@/lib/format";

type ViewProps = {
	session: LocalSession;
	state: LiveState;
	now: Date;
	onEnd: () => void;
	ending: boolean;
};

function secondsUntil(time: Date | null, now: Date): number {
	return time
		? Math.max(0, (time.getTime() - now.getTime()) / MS_PER_SECOND)
		: 0;
}

function Studying({ session, state, onEnd, ending }: ViewProps) {
	const router = useRouter();
	const { flow } = session.rules;
	const pausesLeft = flow.maxPauses - state.pausesUsed;
	const pagePace = pace(state.studiedSeconds, state.pages);

	return (
		<>
			<View className="mt-12 items-center gap-3.5">
				<RingIcon icon="lock-closed" />
				<Heading
					title={session.subject.name}
					subtitle={LOCK_MODE_INFO[session.mode].live}
				/>
				<Stat
					label="Time Left"
					value={clock(state.remainingSeconds)}
					size="hero"
				/>
				<ProgressBar fraction={state.studiedSeconds / state.capSeconds} />
				<Stat label="Elapsed" value={clock(state.studiedSeconds)} />
				<Stat label="Pages">
					<View className="flex-row items-center gap-3">
						<Text className="text-foreground text-[26px] font-bold">
							{state.pages}
						</Text>
						<RoundButton
							icon="add"
							label="Add a page"
							onPress={() => logPage()}
						/>
					</View>
				</Stat>
				<Stat
					label="Pace"
					value={pagePace ?? "–"}
					suffix={pagePace ? "/page" : undefined}
				/>
			</View>
			<View className="items-center gap-3 pb-4">
				{session.mode === "deep_lock" ? (
					<>
						<TextLink
							tone="foreground"
							label="Emergency unlock"
							onPress={() => router.push("/session/emergency")}
						/>
						<Text className="text-subtle-foreground text-[11px]">
							Ends the session unfinished and breaks your streak
						</Text>
					</>
				) : (
					<>
						<View className="flex-row gap-2">
							<GhostButton
								compact
								icon="pause"
								label={`Pause · ${pausesLeft} left`}
								disabled={pausesLeft <= 0}
								onPress={() => recordEvent("pause")}
							/>
							<GhostButton
								compact
								icon="cafe-outline"
								label={`Break · ${flow.breakMinutes} min`}
								onPress={() => recordEvent("break_start")}
							/>
						</View>
						<TextLink
							tone="foreground"
							label={ending ? "Saving…" : "End and save"}
							onPress={onEnd}
						/>
					</>
				)}
			</View>
		</>
	);
}

function Paused({ session, state, now, onEnd, ending }: ViewProps) {
	const { flow } = session.rules;
	return (
		<>
			<View className="mt-16 items-center gap-5">
				<RingIcon icon="pause" />
				<Heading title="Paused" subtitle="Flow mode" />
				<Text className="text-foreground text-lg font-bold">
					{session.subject.name}
				</Text>
				<Stat label="Studied" value={clock(state.studiedSeconds)} />
				<Stat
					label="Pauses Left"
					value={`${Math.max(0, flow.maxPauses - state.pausesUsed)} of ${flow.maxPauses}`}
				/>
				<Stat
					label="Auto-Resume In"
					value={clock(secondsUntil(state.autoEndsAt, now))}
				/>
				<Text className="text-subtle-foreground text-center text-xs">
					The timer stops while you're paused. Deep Lock has no pause.
				</Text>
			</View>
			<View className="gap-3 pb-4">
				<PrimaryButton
					icon="play"
					label="Resume"
					onPress={() => recordEvent("resume")}
				/>
				<GhostButton
					label={ending ? "Saving…" : "End and save"}
					onPress={onEnd}
					disabled={ending}
				/>
			</View>
		</>
	);
}

function OnBreak({ session, state, now }: ViewProps) {
	return (
		<>
			<View className="mt-16 items-center gap-5">
				<RingIcon icon="cafe-outline" />
				<Heading title="Break time" subtitle="Flow mode" />
				<Text className="text-foreground text-lg font-bold">
					{session.subject.name}
				</Text>
				<Stat
					label="Break Left"
					value={clock(secondsUntil(state.autoEndsAt, now))}
					size="large"
				/>
				<Stat label="Studied So Far" value={duration(state.studiedSeconds)} />
				{state.autoEndsAt ? (
					<Stat label="Back At" value={timeOfDay(state.autoEndsAt)} />
				) : null}
			</View>
			<View className="gap-3 pb-4">
				<PrimaryButton
					icon="lock-closed"
					label="End break and lock in"
					onPress={() => recordEvent("break_end")}
				/>
				<Text className="text-subtle-foreground text-center text-xs">
					The timer starts again automatically when the break ends.
				</Text>
			</View>
		</>
	);
}

function Conflict({ session }: { session: LocalSession }) {
	const router = useRouter();
	const message =
		session.conflict === "other_device"
			? "Another phone is keeping time for this session now, so this one stopped tracking."
			: "Studya couldn't accept this session. It wasn't saved.";
	return (
		<View className="flex-1 justify-center gap-4">
			<Heading title={session.subject.name} subtitle="Session stopped here" />
			<Notice message={message} />
			<PrimaryButton
				label="OK"
				onPress={() => {
					replaceLocalSession(null);
					router.replace("/");
				}}
			/>
		</View>
	);
}

export default function LiveSessionScreen() {
	const router = useRouter();
	const queryClient = useQueryClient();
	const live = useLive();
	const [ending, setEnding] = useState(false);

	const timeUp =
		live !== null &&
		live.state.phase === "studying" &&
		live.state.remainingSeconds === 0 &&
		!live.session.ending;
	const interrupted = live?.state.phase === "interrupted";

	useEffect(() => {
		if (timeUp) router.replace("/session/time-up");
		else if (interrupted) router.replace("/session/interrupted");
	}, [timeUp, interrupted, router]);

	if (!live) return <Redirect href="/" />;
	const { session, state, now } = live;

	const onEnd = () => {
		setEnding(true);
		finishAndShow("ended_early", router, queryClient).catch(
			(error: unknown) => {
				console.error("Ending the session failed", error);
				setEnding(false);
			},
		);
	};

	const props: ViewProps = { session, state, now, onEnd, ending };

	return (
		<Screen className="justify-between">
			{session.conflict ? (
				<Conflict session={session} />
			) : state.phase === "paused" ? (
				<Paused {...props} />
			) : state.phase === "break" ? (
				<OnBreak {...props} />
			) : (
				<Studying {...props} />
			)}
		</Screen>
	);
}
