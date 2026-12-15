import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { expo } from "@better-auth/expo";
import type { Database } from "@studya/db";
import * as schema from "@studya/db/schema/auth";
import { betterAuth } from "better-auth";
import { username } from "better-auth/plugins";

import { AUTH_BASE_PATH } from "./paths";

const DEFAULT_TIMEZONE = "UTC";

export type AuthConfig = {
	BETTER_AUTH_URL: string;
	BETTER_AUTH_SECRET: string;
	TRUSTED_ORIGINS: readonly string[];
};

export function createAuth(env: AuthConfig, database: Database) {
	return betterAuth({
		basePath: AUTH_BASE_PATH,
		baseURL: env.BETTER_AUTH_URL,
		secret: env.BETTER_AUTH_SECRET,
		trustedOrigins: [...env.TRUSTED_ORIGINS],
		database: drizzleAdapter(database, {
			provider: "pg",
			schema,
		}),
		emailAndPassword: {
			enabled: true,
			revokeSessionsOnPasswordReset: true,
		},
		account: {
			encryptOAuthTokens: true,
		},
		verification: {
			storeIdentifier: "hashed",
		},
		user: {
			additionalFields: {
				timezone: {
					type: "string",
					required: true,
					defaultValue: DEFAULT_TIMEZONE,
					input: false,
				},
				isPrivate: {
					type: "boolean",
					required: true,
					defaultValue: false,
					input: false,
				},
				metadata: { type: "json", required: false, input: false },
			},
		},
		advanced: {
			defaultCookieAttributes: {
				sameSite: "none",
				secure: true,
				httpOnly: true,
			},
		},
		plugins: [expo(), username()],
	});
}

export type Session = ReturnType<typeof createAuth>["$Infer"]["Session"];
