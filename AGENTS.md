# Studya

A study app: an Expo phone app, a Next.js web app, and a Hono + oRPC server on Postgres (Neon) through Drizzle, with Better Auth. Bun workspaces and Turborepo.

| Path            | What lives there                                     | Guide                     |
| --------------- | ---------------------------------------------------- | ------------------------- |
| `apps/server`   | Hono server: mounts auth, oRPC and the API reference | `apps/server/AGENTS.md`   |
| `apps/native`   | Expo app (expo-router, Uniwind)                      | `apps/native/AGENTS.md`   |
| `apps/web`      | Next.js app                                          | `apps/web/AGENTS.md`      |
| `packages/api`  | oRPC procedures and domain modules                   | `packages/api/AGENTS.md`  |
| `packages/db`   | Drizzle schema, relations, migrations                | `packages/db/AGENTS.md`   |
| `packages/auth` | Better Auth configuration                            | `packages/auth/AGENTS.md` |
| `packages/ui`   | Shared web UI components                             |                           |
| `design/`       | Exported design screens, reference only              |                           |

Read the guide of every folder you change before changing it.

## Codebase rules

- No comments in code, ever. Names and structure carry the meaning. Tool directives that change behaviour (`/* @__PURE__ */`, `/// <reference>`, JS `@type` annotations, varlock `#` lines in `.env.schema`) are not comments and stay.
- Always build the right implementation. Effort or complexity is never a reason to pick a cheaper option.
- No test files. Verify against the real system: the real server, the real database, real requests.
- No hardcoded values. See "Values and configuration" below.

## Working with the owner

- Explain every step as it is built.
- Technical decisions belong to the owner: present the options with their benefits and tradeoffs, give a recommendation, and wait for the choice.
- Schema changes are shown as a migration and approved before they run on any database.
- Commit only when asked. Never add a Claude co-author line.

## Values and configuration

- Anything that differs between environments (URLs, origins, hosts, ports, schemes, secrets, credentials, feature switches) is an environment variable, declared in the app's `.env.schema` with a type, and read through the generated `ENV` object. Never through `process.env` directly, and never as a literal fallback.
- Secrets are never `NEXT_PUBLIC_` or `EXPO_PUBLIC_`: those ship inside the app bundle.
- Product rules (limits, durations, thresholds) are defined once, in one place, and referenced by name. A number or string that means something is never written inline twice.
- Fixed sets of values come from their single source: Postgres enums are read from `pgEnum(...).enumValues`, never retyped as string lists.
- Types are derived, never retyped: from the Drizzle schema (`$inferSelect`, `$inferInsert`, `drizzle-orm/zod`) or from Zod (`z.infer`).
- Errors cross the API as stable codes with typed data. Wording shown to people belongs to the apps.

## TypeScript

- `strict` is on, plus `noUncheckedIndexedAccess`. Keep both.
- No `any`. Use `unknown` and narrow it. No `as` casts to silence errors; fix the types. No non-null assertions (`!`): handle the missing case.
- Validate every value that crosses a boundary (request input, env, database JSON, storage) at that boundary with Zod. Types alone don't check runtime data.
- Prefer `type` aliases and discriminated unions. Model states so impossible ones can't be written.
- Use `import type` for type-only imports (`verbatimModuleSyntax` is on).
- Named exports only, except where a framework requires a default export (Next.js pages and layouts, Expo routes).
- No barrel files that re-export folders: import from the file that defines the thing.
- Pure logic lives in plain functions with explicit inputs (including the current time) so it can be reused by the server and workers.
- Await every promise or handle it explicitly.

## Formatting and checks

- Biome formats and lints, with tabs as configured in `biome.json`. Run `npx biome check --write <files you changed>`; every file you touch must come out with no errors.
- `bun run check-types` must pass across the workspace.
- `bun run check` runs Biome over the whole repo and also writes fixes.
