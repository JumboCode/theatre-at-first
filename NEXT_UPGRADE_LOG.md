# Next.js upgrade log (issue #149)

Branch: `next-upgrade`. One commit per major version.

Package manager: the repo is on **pnpm** (`pnpm-lock.yaml`, README), so every
step uses pnpm 9 (`corepack pnpm@9 ...`), not the `npm` commands in the issue.

## Starting versions (main @ 049ae1a)

| Package | Installed | Latest stable (2026-12-02) |
| --- | --- | --- |
| next | 13.5.5 | 16.5.0 |
| react / react-dom | 18.2.0 | 19.3.1 |
| eslint-config-next | 13.5.5 | 16.5.0 |
| @clerk/nextjs | 4.30.0 | 7.10.12 |
| eslint | 8.51.0 | 10.16.0 |
| node (local) | v22.20.0 | Next 16 needs >= 20.9.0 |

Baseline: `next build` passes on 13.5.5 before any change.

## 13.5.5 -> 14.2.35

Guide: https://nextjs.org/docs/app/guides/upgrading/version-14

- `next` and `eslint-config-next` -> 14.2.35.
- `eslint` 8.51.0 -> 8.57.1. The newer `eslint-config-next` pulls in
  `@typescript-eslint` 8, which needs eslint >= 8.57.
- **Breaking change:** Server Actions are stable, so
  `experimental.serverActions: true` in `next.config.js` is no longer a valid
  option. Removed it.
- Codemods `next-og-import` and `metadata-to-viewport-export` ran with no
  changes (we don't use `ImageResponse` or `viewport` metadata).
- React stays on 18 and Clerk on v4 for this step; both support Next 14.

Checks: `next build` passes, `next lint` shows the same 3 `<img>` warnings as
before, `next dev` loads the home page (200). Signed-out requests to
`/inventory`, `/item/1`, etc. redirect to sign-in (307), same as on 13.

## 14.2.35 -> 15.5.29 (React 18 -> 19, Clerk 4 -> 6)

Guides:
- https://nextjs.org/docs/app/guides/upgrading/version-15
- https://react.dev/blog/2024/04/25/react-19-upgrade-guide
- https://clerk.com/docs/upgrade-guides/core-2/nextjs (Clerk 4 -> 5) and
  https://clerk.com/docs/upgrade-guides/nextjs/v6

Versions: `next` 15.5.29, `react`/`react-dom` 19.3.1, `eslint-config-next`
15.5.29, `@types/react`/`@types/react-dom` 19, `@clerk/nextjs` 6.39.10,
`lucide-react` 0.577.0.

Why Clerk and lucide moved too: Clerk 4 does not support Next 15 or React 19,
and `lucide-react` 0.365 only declares React <= 18 as a peer. Clerk 6 was
picked (not 7) to keep this step small; it supports Next 14, 15 and 16.

Breaking changes hit:

1. **`params` is now a Promise** in pages and route handlers. Fixed by the
   `next-async-request-api` codemod in `src/app/item/[id]/page.tsx`,
   `src/app/edit/[id]/page.tsx` and `src/app/api/route/[filepath]/route.ts`
   (`const params = await props.params`).
2. **Route handler second argument is type-checked.** `GET(_request, _params: {})`
   in `list-items`, `list-tags` and `list-categories` failed the build
   ("`{}` is not a valid type for the function's second argument"). The
   arguments were unused, so they are now `GET()`.
3. **Clerk `authMiddleware` is gone.** `src/middleware.ts` now uses
   `clerkMiddleware` + `createRouteMatcher` from `@clerk/nextjs/server`, with
   the same list of public routes; everything else calls `auth.protect()`.
   The old `publicRoutes` and `ignoredRoutes` lists were identical, so one
   matcher covers both.
4. **React 19 types: `onInput` gets an `InputEvent`, not a `ChangeEvent`.**
   Three `handleSearch` handlers (`inventory/page.tsx`, `tagDropdown.tsx`,
   `collectionViewFilter/selectionComponent.tsx`) were retyped to
   `React.InputEvent<HTMLInputElement>` and read `event.currentTarget.value`.
   No runtime change.

Behaviour changes to be aware of (nothing fixed here, by design):

- **GET route handlers are no longer cached by default.** `/list-items`,
  `/list-tags` and `/list-categories` were prerendered at build time on 13/14
  and refreshed through `revalidatePath`; on 15 they run on every request.
  Data is always fresh; the cost is one DB query per request. The existing
  `revalidatePath` calls for these routes are now redundant but harmless.
- **`/`, `/inventory` and `/item-upload` are now static** in the build output.
  Clerk 6's `<ClerkProvider>` no longer forces every page to render
  dynamically. These pages fetch their data client-side, so this is fine.
- **Signed-out requests to protected routes:** page navigations still redirect
  to sign-in (307). Non-page requests (e.g. `fetch("/list-items")` while
  signed out) now get a **404** from `auth.protect()` instead of a redirect.
- In dev, Clerk 5+ answers the first page load with a 307 "handshake" redirect
  to the Clerk dev domain and back. Browsers follow it transparently.

Skipped / to revisit:

- `next lint` prints a deprecation notice; it is removed in 16 (handled in the
  next step).
- Signed-in flows were not checked at this step; see "Fixes after signed-in
  testing" at the end. Image upload/delete can't be tested locally without
  the R2 env vars.
- `aws-sdk` v2 prints an end-of-support warning on every build (pre-existing).

Checks: `next build` passes, `tsc --noEmit` clean, `next lint` shows the same
3 `<img>` warnings, `next dev` serves the home page (200).

## 15.5.29 -> 16.5.0 (latest stable)

Guide: https://nextjs.org/docs/app/guides/upgrading/version-16 (also shipped
in `node_modules/next/dist/docs/app/guides/upgrading/version-16.md`).

Versions: `next` 16.5.0, `eslint-config-next` 16.5.0, `eslint` 8.57.1 -> 9.39.5.
React was already on 19.3.1 (latest) from the previous step. Added `.nvmrc`
(`22`); Next 16 needs Node >= 20.9.

Breaking changes hit:

1. **`middleware` is renamed to `proxy`.** `src/middleware.ts` ->
   `src/proxy.ts` (contents unchanged; Clerk's default export works as-is).
   The `middleware-to-proxy` codemod did not pick the file up, so it was
   renamed by hand. Proxy always runs on the Node.js runtime, not edge.
2. **`next lint` is removed** and `next build` no longer lints. The
   `next-lint-to-eslint-cli` codemod changed the `lint` script to `eslint .`
   and bumped ESLint to 9. Its generated config needed manual cleanup:
   `.eslintrc.json` is replaced by a flat config in `eslint.config.mjs`
   (`eslint-config-next/core-web-vitals`).
3. **Turbopack is the default bundler** for `dev` and `build`. It is stricter
   than webpack: the build failed on an unused
   `import { revalidatePath } from "next/cache"` in the client component
   `src/app/inventory/page.tsx` (server-only API in a `"use client"` file).
   Removed the unused import.
4. **tsconfig:** Next now requires `"jsx": "react-jsx"` and adds
   `.next/dev/types/**/*.ts` to `include` (dev and build use separate output
   directories). Applied both.

New lint finding (not fixed):

- `eslint-config-next` 16 turns on the React Compiler lint rules.
  `react-hooks/set-state-in-effect` reports an **error** on the search effect
  in `src/app/inventory/page.tsx` (line ~113, `updateSearchResults(...)`
  inside `useEffect`). That code predates the upgrade, so the rule is set to
  `warn` in `eslint.config.mjs` instead of refactoring the search logic here.
  Follow-up: derive the filtered results with `useMemo` and put the rule back
  to its default.

Skipped / to revisit:

- **`AGENTS.md`:** `next dev` on 16 writes an `AGENTS.md` at the repo root
  (pointers to the bundled docs for AI coding tools) and re-creates it if
  deleted. It is left **uncommitted** on this branch. The team should either
  commit it or set `agentRules: false` (and `experimental.agentUpgrade: false`)
  in `next.config.js`.
- **Clerk 7** is available (`@clerk/nextjs` 7.10.12). Staying on 6.39.10,
  which officially supports Next 16; pnpm reports two deprecated Clerk
  sub-packages (`@clerk/clerk-react`, `@clerk/types`) that go away with 7.
- **ESLint 10** is available and supported by `eslint-config-next` >= 16.4;
  ESLint 9 is flagged as no longer supported. Not bumped here.
- Signed-out, non-page requests to protected routes (e.g. `/list-items`) now
  get a 307 to the Clerk sign-in page again (on 15 they got a 404). Page
  navigations redirect as before.
- Signed-in flows were checked afterwards; see "Fixes after signed-in
  testing" at the end.
- `next/image` defaults changed in 16 (`qualities`, `imageSizes`,
  `minimumCacheTTL`, no local-IP sources). We don't set `quality` or use
  query strings on local images, so nothing was needed; item images from R2
  should still be eyeballed once.
- Pre-existing warnings left alone: 3 `<img>` lint warnings, `aws-sdk` v2
  end-of-support notice, outdated `caniuse-lite`.

Checks: `next build` (Turbopack) passes, `tsc --noEmit` clean, `eslint .`
exits 0 (4 warnings), `next dev` serves the home page.

## Final versions

| Package | Before | After |
| --- | --- | --- |
| next | 13.5.5 | 16.5.0 |
| react / react-dom | 18.2.0 | 19.3.1 |
| eslint-config-next | 13.5.5 | 16.5.0 |
| @clerk/nextjs | 4.30.0 | 6.39.10 |
| eslint | 8.51.0 | 9.39.5 |
| lucide-react | 0.365.0 | 0.577.0 |
| @types/react | 18 | 19 |

## Fixes after signed-in testing (on 16.5.0)

Clicking through the app while signed in turned up one break the build did
not catch, plus one noisy warning.

1. **Item page returned a 500.** `src/app/item/[id]/page.tsx` called
   `revalidatePath(`/edit/${id}`)` while rendering. Next 16 throws on that
   ("can't be called during render"). The build missed it because the call
   only runs when a signed-in user opens an item. Removed the call and its
   import: the edit page already queries the database on every request, so it
   had no effect.
2. **`Invalid DOM property` console errors on the inventory page.** Two SVG
   icons in `src/components/collectionViewFilter/displayComponent.tsx` used
   `fill-rule` / `clip-rule`. Renamed to `fillRule` / `clipRule`. This was
   already on `main`; Next 16's dev overlay just shows it more loudly.

Checked in a signed-in browser on 16.5.0, all working: inventory load,
search, tag filter, category filter, item page, "Item Not Found" for a
made-up ID, adding an item (redirects to the new item), tag editing, the edit
page (save + redirect), deleting an item, and the landing page images.

Still not checked:

- The admin-only Edit and Delete **buttons** (test account is not an admin).
  The edit page was opened by URL and the delete route was called directly.
- Image upload and camera capture (needs the R2 env vars).
- Signing out and back in through the UI.

Existing problem, not from the upgrade:

- `/item/107` crashes ("This page couldn't load"). Its `imageUrl` points at
  `placehold.co`, and `images.remotePatterns` in `next.config.js` only allows
  paths like `/image-*.jpeg`. The config is unchanged from `main`. Either fix
  the test data or loosen the pattern.
