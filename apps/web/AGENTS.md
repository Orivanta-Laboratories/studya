<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# apps/web

Next.js 16 (App Router), React 19, Tailwind 4, shared components from `packages/ui`, TanStack Query with the oRPC client, Better Auth.

- Read the matching guide in `node_modules/next/dist/docs` before writing Next.js code; this version differs from older ones.
- Server Components by default. Add `"use client"` only for state, effects, event handlers or browser APIs, as low in the tree as possible.
- Data comes from the Studya API through the oRPC client. Server Components never call the app's own Route Handlers.
- Pass Client Components only the fields they need, never whole records.
- `cookies()`, `headers()`, `params` and `searchParams` are async: await them.
- Fetch in parallel with `Promise.all`; avoid request waterfalls.
- Configuration comes from `ENV` (varlock). Only `NEXT_PUBLIC_` values reach the browser, and never secrets.
- Authorisation happens on the server for every request; client checks are only for display.
