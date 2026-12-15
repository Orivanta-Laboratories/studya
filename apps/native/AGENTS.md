# apps/native

Expo (SDK 58), expo-router, Uniwind (Tailwind for React Native), HeroUI Native, TanStack Query with the oRPC client, Better Auth's Expo client.

- Configuration comes from `ENV` (varlock). Public values are `EXPO_PUBLIC_` and read statically; they ship in the bundle, so no secrets ever.
- Read app config at runtime with `Constants.expoConfig`; never import `app.json`.
- The React Compiler is on: don't add `useMemo`, `useCallback` or `React.memo` by hand. Opt a component out with `"use no memo"` only for a measured reason.
- Keep the JS thread free during gestures and animations: use Reanimated worklets and Gesture Handler, never `PanResponder` or JS-driven animation.
- Long lists use a virtualised list with stable keys and fixed or measured item sizes.
- Data comes from the oRPC client through TanStack Query; never call `fetch` to the server directly.
- Secrets and session data live in `expo-secure-store`, never in `AsyncStorage`.
- Static `import`/`export` only; no `require`, no barrel files.
- Profile before optimising: press `j` in Expo CLI for DevTools and highlight re-renders.
