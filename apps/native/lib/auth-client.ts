import { expoClient } from "@better-auth/expo/client";
import { AUTH_BASE_PATH } from "@studya/auth/paths";
import { createAuthClient } from "better-auth/react";
import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";
import { z } from "zod";

import { ENV } from "../src/env";

const appScheme = z.string().min(1).parse(Constants.expoConfig?.scheme);

export const authClient = createAuthClient({
	baseURL: ENV.EXPO_PUBLIC_SERVER_URL,
	basePath: AUTH_BASE_PATH,
	plugins: [
		expoClient({
			scheme: appScheme,
			storagePrefix: appScheme,
			storage: SecureStore,
		}),
	],
});
