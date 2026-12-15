import { Ionicons } from "@expo/vector-icons";
import { ORPCError } from "@orpc/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Input, TextField, useThemeColor } from "heroui-native";
import { useState } from "react";
import {
	ActivityIndicator,
	Pressable,
	SectionList,
	Text,
	View,
} from "react-native";

import { GhostButton, PrimaryButton, Screen } from "@/components/studya/ui";
import { updateDraft } from "@/features/lock-in/draft";
import { duration } from "@/lib/format";
import { uuidv7 } from "@/lib/ids";
import { currentTimezone } from "@/lib/timezone";
import { client, orpc } from "@/utils/orpc";

const RECENT_COUNT = 3;
const ROW_HEIGHT = 64;

type Subject = { id: string; name: string };

export default function SubjectPickerScreen() {
	const router = useRouter();
	const queryClient = useQueryClient();
	const muted = useThemeColor("muted");
	const accent = useThemeColor("accent");
	const [search, setSearch] = useState("");
	const [creating, setCreating] = useState(false);
	const [newName, setNewName] = useState("");
	const timezone = currentTimezone();

	const subjects = useQuery(
		orpc.subjects.list.queryOptions({ input: { timezone } }),
	);

	const choose = (subject: Subject) => {
		updateDraft({ subject: { id: subject.id, name: subject.name } });
		router.back();
	};

	const create = useMutation({
		mutationFn: (name: string) =>
			client.subjects.create({ id: uuidv7(), name }),
		onSuccess: async (subject) => {
			await queryClient.invalidateQueries({
				queryKey: orpc.subjects.key(),
			});
			choose(subject);
		},
	});

	const query = search.trim().toLowerCase();
	const all = (subjects.data ?? []).filter((subject) =>
		subject.name.toLowerCase().includes(query),
	);
	const recent = all
		.filter((subject) => subject.lastStudiedAt !== null)
		.sort(
			(a, b) =>
				(b.lastStudiedAt?.getTime() ?? 0) - (a.lastStudiedAt?.getTime() ?? 0),
		)
		.slice(0, RECENT_COUNT);
	const sections = [
		...(recent.length > 0 ? [{ title: "Recent", data: recent }] : []),
		{ title: "All subjects", data: all },
	];

	const createError =
		create.error instanceof ORPCError
			? create.error.code === "SUBJECT_NAME_TAKEN"
				? "You already have a subject with that name."
				: "That subject can't be created."
			: create.error
				? "Couldn't reach Studya. Try again."
				: null;

	return (
		<Screen className="pt-4">
			<View className="flex-row items-center justify-between py-3">
				<Text className="text-foreground text-[22px] font-bold">Subject</Text>
				<Pressable
					accessibilityLabel="Close"
					onPress={() => router.back()}
					hitSlop={10}
				>
					<Ionicons name="close" size={26} color={muted} />
				</Pressable>
			</View>

			<TextField>
				<Input
					placeholder="Search subjects"
					value={search}
					onChangeText={setSearch}
					autoCorrect={false}
				/>
			</TextField>

			{subjects.isPending ? (
				<ActivityIndicator className="mt-10" color={accent} />
			) : subjects.isError ? (
				<Text className="text-subtle-foreground mt-10 text-center">
					Couldn't load your subjects.
				</Text>
			) : (
				<SectionList
					className="mt-2"
					sections={sections}
					keyExtractor={(item, index) => `${item.id}-${index}`}
					stickySectionHeadersEnabled={false}
					keyboardShouldPersistTaps="handled"
					renderSectionHeader={({ section }) => (
						<Text className="text-muted mt-4 mb-1 text-xs font-semibold uppercase">
							{section.title}
						</Text>
					)}
					renderItem={({ item }) => (
						<Pressable
							accessibilityRole="button"
							onPress={() => choose(item)}
							style={{ height: ROW_HEIGHT }}
							className="border-separator active:bg-surface justify-center border-b"
						>
							<Text className="text-foreground text-base font-semibold">
								{item.name}
							</Text>
							<Text className="text-muted text-[13px]">
								{item.monthSeconds > 0
									? `${duration(item.monthSeconds)} this month`
									: "No sessions yet"}
							</Text>
						</Pressable>
					)}
					ListEmptyComponent={
						<Text className="text-subtle-foreground mt-6 text-center">
							No subjects match “{search}”.
						</Text>
					}
				/>
			)}

			<View className="gap-2 pt-2 pb-4">
				{creating ? (
					<>
						<TextField>
							<Input
								autoFocus
								placeholder="Subject name"
								value={newName}
								onChangeText={setNewName}
							/>
						</TextField>
						{createError ? (
							<Text className="text-danger text-[13px]">{createError}</Text>
						) : null}
						<PrimaryButton
							label="Add subject"
							loading={create.isPending}
							disabled={newName.trim().length === 0}
							onPress={() => create.mutate(newName.trim())}
						/>
					</>
				) : (
					<GhostButton
						icon="add"
						label="New subject"
						onPress={() => {
							setNewName(search.trim());
							setCreating(true);
						}}
					/>
				)}
			</View>
		</Screen>
	);
}
