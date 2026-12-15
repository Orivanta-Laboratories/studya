# packages/auth

Better Auth 1.7 with the Drizzle adapter, the Expo plugin and the username plugin.

- Never edit `packages/db/src/schema/auth.ts` by hand. Change this config, then run `bun run auth:generate` from the root and generate a migration.
- `baseURL`, `secret` and `trustedOrigins` come from the environment. Production never trusts localhost or `exp://`.
- The secret is at least 32 random bytes (`openssl rand -base64 32`). Rotate with `secrets` versions, never by replacing it in place.
- Keep `disableCSRFCheck` and `disableOriginCheck` off.
- Keep cookie defaults (`httpOnly`, `SameSite=Lax`, `Secure` over HTTPS) unless a deployment requires otherwise.
- Custom routes that call `auth.api` skip Better Auth's origin checks: verify the origin with `(await auth.$context).isTrustedOrigin(origin)` when they change state.
- Extra user fields go through `user.additionalFields`. Fields users must not set have `input: false` and change only through validated API procedures. Never store secrets in them.
- Rate limiting is on in production. Behind a proxy, set `advanced.ipAddress` to the header the proxy controls; `x-forwarded-for` alone can be forged.
- Encrypt stored OAuth tokens, hash verification identifiers, and revoke sessions on password reset.
