# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM (not used by Cinema)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Cinema artifact

`artifacts/cinema` is an Arabic (RTL), TV-optimized streaming aggregator with three sections: Movies, TV Series, and Live Football. It stores no media — metadata is proxied from TMDB (`TMDB_API_KEY` secret) and football matches come from the Scorebat public feed. Playback uses third-party embed players returned as `embedUrl` plus an `embedSources[]` server switcher (vidsrc.cc, vidsrc.to, embed.su, vidsrc.xyz). Player iframe is sandboxed (`allow-scripts allow-same-origin allow-forms allow-presentation allow-orientation-lock`) with `referrerPolicy="no-referrer"` to block popunder/redirect ads. Movies have a YTS-based download dialog (`/api/movies/:id/downloads`) returning Magnet + .torrent links across multiple YTS mirrors.

Key backend modules:
- `artifacts/api-server/src/lib/tmdb.ts` — TMDB fetch helper with 5-minute in-memory cache, image URL builders, embed URL helpers, 4 reliable embed sources
- `artifacts/api-server/src/lib/yts.ts` — YTS multi-mirror torrent fetcher (yts.am/lt/rs/ag fallback; yts.mx blocked in env)
- `artifacts/api-server/src/lib/scorebat.ts` — Scorebat feed with 2-minute cache and live-match heuristic
- `artifacts/api-server/src/routes/{home,movies,tv,search,football}.ts` — proxy routes
- `/movies/arabic` and `/tv/arabic` — TMDB discover with `with_original_language=ar`, vote_count.gte=5

Key frontend modules:
- `artifacts/cinema/src/components/player.tsx` — sandboxed iframe + server switcher
- `artifacts/cinema/src/components/download-dialog.tsx` — YTS download dialog (magnet + torrent buttons)
- `artifacts/cinema/src/pages/movies.tsx` and `tv.tsx` — Arabic tab is the default landing tab

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
