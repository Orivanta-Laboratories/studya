import { Ionicons } from "@expo/vector-icons";
import { cn, useThemeColor } from "heroui-native";
import type { ComponentProps, ReactNode } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type IconName = ComponentProps<typeof Ionicons>["name"];

const ICON_SIZE = { small: 18, regular: 22, ring: 32 } as const;
const PERCENT = 100;

export function Screen({
	children,
	className,
}: {
	children: ReactNode;
	className?: string;
}) {
	const insets = useSafeAreaInsets();
	return (
		<View
			className={cn("bg-background flex-1 px-6", className)}
			style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
		>
			{children}
		</View>
	);
}

export function Stat({
	label,
	value,
	suffix,
	size = "regular",
	children,
}: {
	label: string;
	value?: string;
	suffix?: string;
	size?: "regular" | "large" | "hero";
	children?: ReactNode;
}) {
	return (
		<View className="items-center">
			<Text className="text-subtle-foreground text-[13px] font-medium">
				{label}
			</Text>
			{value === undefined ? null : (
				<Text
					className={cn(
						"text-foreground font-bold tracking-tight",
						size === "regular" && "text-[26px]",
						size === "large" && "text-[34px]",
						size === "hero" && "text-[64px] leading-[68px]",
					)}
				>
					{value}
					{suffix ? <Text className="text-[22px]"> {suffix}</Text> : null}
				</Text>
			)}
			{children}
		</View>
	);
}

export function PrimaryButton({
	label,
	icon,
	onPress,
	disabled,
	loading,
}: {
	label: string;
	icon?: IconName;
	onPress: () => void;
	disabled?: boolean;
	loading?: boolean;
}) {
	const foreground = useThemeColor("accent-foreground");
	return (
		<Pressable
			accessibilityRole="button"
			disabled={disabled || loading}
			onPress={onPress}
			className={cn(
				"bg-accent active:bg-accent-pressed h-[54px] flex-row items-center justify-center gap-2 rounded-full",
				(disabled || loading) && "opacity-50",
			)}
		>
			{loading ? (
				<ActivityIndicator color={foreground} />
			) : icon ? (
				<Ionicons name={icon} size={ICON_SIZE.regular} color={foreground} />
			) : null}
			<Text className="text-accent-foreground text-base font-bold">
				{label}
			</Text>
		</Pressable>
	);
}

export function GhostButton({
	label,
	icon,
	onPress,
	compact,
	disabled,
}: {
	label: string;
	icon?: IconName;
	onPress: () => void;
	compact?: boolean;
	disabled?: boolean;
}) {
	const foreground = useThemeColor("foreground");
	return (
		<Pressable
			accessibilityRole="button"
			disabled={disabled}
			onPress={onPress}
			className={cn(
				"border-border bg-scrim active:border-muted flex-row items-center justify-center gap-2 rounded-full border-[1.5px]",
				compact ? "h-10 px-3.5" : "h-[50px] px-5",
				disabled && "opacity-50",
			)}
		>
			{icon ? (
				<Ionicons name={icon} size={ICON_SIZE.small} color={foreground} />
			) : null}
			<Text
				className={cn(
					"text-foreground font-semibold",
					compact ? "text-[13px]" : "text-[15px]",
				)}
			>
				{label}
			</Text>
		</Pressable>
	);
}

export function RoundButton({
	icon,
	label,
	onPress,
	disabled,
}: {
	icon: IconName;
	label: string;
	onPress: () => void;
	disabled?: boolean;
}) {
	const foreground = useThemeColor("foreground");
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={label}
			disabled={disabled}
			onPress={onPress}
			hitSlop={4}
			className={cn(
				"border-border bg-scrim size-11 items-center justify-center rounded-full border-[1.5px]",
				disabled && "opacity-40",
			)}
		>
			<Ionicons name={icon} size={ICON_SIZE.regular} color={foreground} />
		</Pressable>
	);
}

export function RingIcon({ icon }: { icon: IconName }) {
	const accent = useThemeColor("accent");
	return (
		<View className="border-accent size-[66px] items-center justify-center rounded-full border-[2.5px]">
			<Ionicons name={icon} size={ICON_SIZE.ring} color={accent} />
		</View>
	);
}

export function ProgressBar({ fraction }: { fraction: number }) {
	const clamped = Math.min(1, Math.max(0, fraction));
	return (
		<View className="bg-track h-1 w-[220px] overflow-hidden rounded-full">
			<View
				className="bg-accent h-full"
				style={{ width: `${clamped * PERCENT}%` }}
			/>
		</View>
	);
}

export function TextLink({
	label,
	onPress,
	tone = "accent",
}: {
	label: string;
	onPress: () => void;
	tone?: "accent" | "foreground";
}) {
	return (
		<Pressable accessibilityRole="button" onPress={onPress} hitSlop={8}>
			<Text
				className={cn(
					"text-sm font-semibold",
					tone === "accent" ? "text-accent" : "text-foreground",
				)}
			>
				{label}
			</Text>
		</Pressable>
	);
}

export function Notice({ message }: { message: string }) {
	return (
		<View className="bg-surface rounded-2xl px-4 py-3">
			<Text className="text-subtle-foreground text-center text-[13px]">
				{message}
			</Text>
		</View>
	);
}

export function Heading({
	title,
	subtitle,
}: {
	title: string;
	subtitle?: string;
}) {
	return (
		<View className="items-center">
			<Text className="text-foreground text-center text-[28px] leading-8 font-bold">
				{title}
			</Text>
			{subtitle ? (
				<Text className="text-foreground text-center text-[13px] font-medium">
					{subtitle}
				</Text>
			) : null}
		</View>
	);
}
