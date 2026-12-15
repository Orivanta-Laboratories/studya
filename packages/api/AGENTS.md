# packages/api

oRPC procedures (`src/routers`) and domain modules (`src/<domain>`).

## Layout

- `src/<domain>/rules.ts`: pure functions and the domain's error codes. No database, no oRPC, no clock: the current time is a parameter.
- `src/<domain>/service.ts`: loads and saves through Drizzle and applies the rules. Takes the database as a parameter. No oRPC imports, so workers can call it.
- `src/routers/<domain>.ts`: oRPC procedures. Validates input, calls the service, maps domain errors to typed oRPC errors, declares output.
- `src/routers/index.ts`: the app router, a plain nested object.

## oRPC (1.x)

- Builders are immutable. Build base procedures once (`publicProcedure`, `protectedProcedure`) and extend them; never rebuild middleware per procedure.
- Middleware must call `next()` and add derived values with `next({ context })`. Declare what it needs with `.$context<...>()`.
- If middleware can run twice (router-level and procedure-level), make it idempotent: reuse a value already in context.
- Declare every error a procedure can return with `.errors({ CODE: { status, data } })`, data typed with Zod. Throw them through the `errors` helper or an `ORPCError` with the same code, status and data. A plain `Error` becomes a 500.
- Never put secrets or internals in error `data`: it is sent to the client.
- Give every procedure an `.output(...)` schema. It documents the contract, strips fields the client must not see, and speeds up type inference.
- Procedure order: `.use`, `.input`, `.output`, `.handler`.
- Don't use the router keys `then`, `bind`, `valueOf`, `toString`, `toJSON`.
- Clients infer types from `AppRouterClient`; the apps reference this package with TypeScript project references, so keep `composite` on.

## Zod (4)

- Define each schema once at module scope and derive variants with `.pick`, `.omit`, `.partial`, `.extend` or shape spreads.
- Derive output schemas from the Drizzle tables with `createSelectSchema` from `drizzle-orm/zod`; never retype a table.
- `z.object` strips unknown keys. Use `z.strictObject` where unexpected keys must be rejected, such as free-form JSON payloads.
- Enums come from their source: `z.enum(table.enumValues)`, narrowed with `.exclude([...])` or `.extract([...])`.
- Use `safeParse` for expected failures. `ZodError` no longer extends `Error` in v4.
- Custom messages use the `error` parameter. Use `z.treeifyError` or `z.flattenError` to format errors.

## Transactions

- Every write touching more than one row or table runs in `db.transaction`, and every query inside uses `tx`, never `db`.
- A row that is read and then changed within a transaction is read with `.for("update")`.
- Make writes idempotent where clients retry: client-generated ids, `onConflictDoNothing` or `onConflictDoUpdate`.
