import * as SecureStore from "expo-secure-store";

import { uuidv7 } from "@/lib/ids";

const DEVICE_ID_KEY = "studya.device-id";

let cached: string | null = null;

export async function getDeviceId(): Promise<string> {
	if (cached) return cached;
	const stored = await SecureStore.getItemAsync(DEVICE_ID_KEY);
	if (stored) {
		cached = stored;
		return stored;
	}
	const created = uuidv7();
	await SecureStore.setItemAsync(DEVICE_ID_KEY, created);
	cached = created;
	return created;
}
