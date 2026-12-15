import { MS_PER_SECOND } from "@studya/api/time";
import { useQuery } from "@tanstack/react-query";
import { Redirect, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";

import { Heading, RingIcon, Screen, TextLink } from "@/components/studya/ui";
import { useDraft } from "@/features/lock-in/draft";
import { beginSession } from "@/features/session/begin";
import { LOCK_MODE_INFO } from "@/features/session/copy";
import { minutesLabel } from "@/lib/format";
import { orpc } from "@/utils/orpc";

const COUNTDOWN_FROM = 3;

export default function CountdownScreen() {
	const router = useRouter();
	const draft = useDraft();
	const [left, setLeft] = useState(COUNTDOWN_FROM);
	const started = useRef(false);
	const { data: rules } = useQuery({
		...orpc.sessions.rules.queryOptions(),
		staleTime: Number.POSITIVE_INFINITY,
	});
	const subject = draft.subject;

	const go = () => {
		if (!subject || !rules) return;
		beginSession({ ...draft, subject }, rules)
			.then(() => router.replace("/session/live"))
			.catch((error: unknown) => {
				console.error("Starting the session failed", error);
				router.back();
			});
	};

	useEffect(() => {
		if (left > 0) {
			const timer = setTimeout(
				() => setLeft((value) => value - 1),
				MS_PER_SECOND,
			);
			return () => clearTimeout(timer);
		}
		if (started.current) return;
		started.current = true;
		go();
	});

	if (!subject || !rules) return <Redirect href="/" />;

	return (
		<Screen className="items-center justify-between py-10">
			<View className="mt-16 items-center gap-4">
				<RingIcon icon="lock-closed" />
				<Text className="text-accent text-xs font-bold tracking-[2px]">
					{LOCK_MODE_INFO[draft.mode].title.toUpperCase()}
				</Text>
				<Heading title={subject.name} subtitle={minutesLabel(draft.minutes)} />
			</View>
			<View className="items-center gap-3">
				<Text className="text-accent text-[120px] leading-[128px] font-bold">
					{Math.max(left, 1)}
				</Text>
				<Text className="text-subtle-foreground text-center text-sm">
					Phone face down. Water nearby. Go.
				</Text>
			</View>
			<View className="items-center gap-5 pb-4">
				<TextLink
					label="Skip countdown"
					onPress={() => {
						setLeft(0);
					}}
				/>
				<TextLink
					label="Cancel"
					tone="foreground"
					onPress={() => router.back()}
				/>
			</View>
		</Screen>
	);
}
