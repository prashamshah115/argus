# Argus — Claude Code Instructions

Argus is an Electron desktop app for financial data exploration. TypeScript/React frontend, Electron main process with tRPC-over-IPC, consuming `@dataplat/sdk` for ClickHouse data access.

## Code Search: Codemogger First (MANDATORY)

**ALWAYS use `codemogger_search` as the PRIMARY code search tool — before `grep`, `find`, `rg`, or any bash file search.**

- **Keyword mode** for exact identifiers: `codemogger_search("AppRouter", mode="keyword")`
- **Semantic mode** for concepts: `codemogger_search("how does chat streaming work", mode="semantic")`
- Fall back to grep/find **only** when codemogger returns no results, you need every reference (not just definitions), or searching non-code files
- After creating/modifying/deleting source files, call `codemogger_reindex`
- If the index doesn't exist yet, run `codemogger_index("/Users/eshaan/projects/3Epsilon/argus")`

## Architecture

```
argus/                          # Electron + React (TypeScript)
├── electron/
│   ├── main.ts                 # Electron entry, tRPC + IPC init
│   ├── preload.ts              # Context-isolated IPC bridge
│   └── ipc-handlers.ts         # tRPC-over-IPC adapter
├── src/                        # React renderer (Vite)
│   ├── App.tsx
│   ├── components/             # Chat, canvas, widgets, sidebar, layout
│   ├── hooks/                  # useChat, useCanvas, etc.
│   ├── lib/                    # tRPC client, Supabase client
│   └── pages/
└── package.json                # depends on @dataplat/sdk (file: link)
```

**Argus ↔ DataPlat boundary:** Argus consumes `@dataplat/sdk` for all ClickHouse reads. No raw SQL in Argus. The SDK lives in `../argus-dataplat/sdk/`.

## Tech Stack

- **Electron** main process + **React** renderer via **Vite**
- **tRPC** over IPC (not HTTP) for main↔renderer communication
- **@dataplat/sdk** for typed, read-only ClickHouse access
- **DuckDB** as per-conversation edge cache (session-scoped, ephemeral)
- Dark-mode design system: layered surfaces, DM Sans + JetBrains Mono + Fraunces

## Key Commands

```bash
npm run dev          # Start dev (Vite + Electron)
npm run build        # Build frontend + electron
npm run typecheck    # Type-check both tsconfigs
npm run package      # electron-forge package
```

## Workflow

1. **Codemogger first** — search before reading files, never guess paths
2. **Plan mode** for any task with 3+ steps or architectural decisions
3. **Verify before done** — typecheck, test, demonstrate correctness
4. **Simplicity first** — minimal changes, find root causes, no hacks
5. **Autonomous bug fixing** — investigate, fix, verify. No hand-holding.

## Never Do

- Never hardcode secrets — use env vars
- Never write raw SQL in Argus — use `@dataplat/sdk`
- Never bypass DuckDB for direct ClickHouse calls from the renderer
- Never use `--no-verify` on git commits
- Never push unless explicitly asked
- Never add dependencies without asking
