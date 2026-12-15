import { ENV } from "@/env";

export function serverUrl(path: string): string {
	const base =
		typeof window === "undefined"
			? (ENV.SERVER_URL ?? ENV.NEXT_PUBLIC_SERVER_URL)
			: ENV.NEXT_PUBLIC_SERVER_URL;
	return new URL(path, base).toString();
}
