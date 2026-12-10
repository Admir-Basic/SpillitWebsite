# spillit-web

Public website for **Spillit**: landing page, terms, privacy, account deletion, support, invite links (`/j/[code]`),
universal/app links and `app-ads.txt`. Spec: `../PLAN.md` §11.

## Stack

Next.js (App Router, Cache Components) · TypeScript strict · Tailwind CSS v4 · next-intl (`en`, `bs`)

## Getting started

```bash
cp .env.example .env.local
pnpm install
pnpm dev            # http://localhost:3000
```

## Scripts

| Script | What it does |
|---|---|
| `pnpm dev` | Dev server on port 3000 |
| `pnpm build` / `pnpm start` | Production build / server (port 3000) |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | `next typegen` + `tsc --noEmit` |

## Notes

- Routes are locale-prefixed (`/en/...`, `/bs/...`); `src/proxy.ts` redirects unprefixed paths. All copy lives in `messages/*.json`.
- `public/.well-known/apple-app-site-association` and `assetlinks.json` contain placeholders (`TEAMID`, SHA-256 fingerprint) to fill in before release.
