import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { expo } from "@better-auth/expo";
import type { Database } from "@studya/db";
import * as schema from "@studya/db/schema/auth";
import { betterAuth } from "better-auth";
import { username } from "better-auth/plugins";

export type AuthConfig = {
  BETTER_AUTH_URL: string;
  BETTER_AUTH_SECRET: string;
  CORS_ORIGIN: string;
};

export function createAuth(
  env: AuthConfig,
  database: Database,
  desktopOrigins: readonly string[] = [],
) {
  return betterAuth({
    database: drizzleAdapter(database, {
      provider: "pg",
      schema,
    }),
    trustedOrigins: [
      env.CORS_ORIGIN,
      ...desktopOrigins,
      "studya://",
      "exp://",
      "http://localhost:8081",
    ],
    emailAndPassword: { enabled: true },
    user: {
      // `input: false` means the login endpoints can't set these. They will
      // only change through our own API, where we validate them.
      additionalFields: {
        timezone: { type: "string", required: true, defaultValue: "UTC", input: false },
        isPrivate: { type: "boolean", required: true, defaultValue: false, input: false },
        metadata: { type: "json", required: false, input: false },
      },
    },
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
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
