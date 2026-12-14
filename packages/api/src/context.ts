import type { Session } from "@studya/auth";
import type { Database } from "@studya/db";

export type Context = {
  session: Session | null;
  db: Database;
};
