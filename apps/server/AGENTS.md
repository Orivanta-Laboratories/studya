# apps/server

Hono on Bun. It mounts Better Auth at `/api/auth/*`, oRPC at `/rpc` and the OpenAPI reference at `/api-reference`.

- Business logic lives in `packages/api`, never here. This app wires handlers, middleware and configuration.
- Configuration comes from `ENV` (generated from `.env.schema` by varlock). Add a variable to the schema with a type before using it.
- App-wide middleware goes in `app.use()`; anything for one group goes on that group.
- No controller classes. If plain Hono routes are added, one module per resource mounted with `app.route()`, handlers created with `createFactory<Env>()`, and input validated with a Standard Schema.
- Errors are logged once, in the oRPC `onError` interceptor or `app.onError`, and never leak stack traces to clients.
- CORS allows only configured origins, with credentials.
