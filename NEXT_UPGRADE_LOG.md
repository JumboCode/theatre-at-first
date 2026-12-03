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
