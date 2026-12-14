import { createAuth } from "@studya/auth";
import { createDb } from "@studya/db";

import { ENV } from "./env.server";

export const db = createDb(ENV);
export const auth = createAuth(ENV, db);
