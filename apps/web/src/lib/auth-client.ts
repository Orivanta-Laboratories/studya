import { AUTH_BASE_PATH } from "@studya/auth/paths";
import { createAuthClient } from "better-auth/react";

import { serverUrl } from "./server-url";

export const authClient = createAuthClient({
	baseURL: serverUrl("/"),
	basePath: AUTH_BASE_PATH,
});
