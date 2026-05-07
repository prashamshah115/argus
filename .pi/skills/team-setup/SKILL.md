---
name: team-setup
description: Pre-flight checklist for launching a pi-team. Load before creating a team or spawning teammates. Covers starting the shared codemogger SSE server (required to prevent agent hangs during parallel codemogger_search calls), and the correct team spawn workflow.
---

# Team Setup

Before spawning any teammates, complete this checklist. Skipping step 1 causes agents to hang when they run `codemogger_search` in parallel.

---

## Step 1 — Start the shared codemogger server

Each agent normally spawns its own codemogger process, which causes model-load races and SQLite contention when multiple agents search simultaneously. The fix is a single shared SSE server that all agents connect to.

Open a dedicated terminal and run:

```bash
./scripts/codemogger-server.sh
```

Leave it running for the lifetime of the team session. The server:
- Loads the embedding model once
- Holds one SQLite connection to `.codemogger/index.db`
- Serves all agents at `http://localhost:4001/sse`

**If the server isn't running**, agents will fail to connect to codemogger and fall back to broken stdio behavior. Check with:

```bash
curl -s http://localhost:4001/sse --max-time 2 && echo "up" || echo "down"
```

---

## Step 2 — Verify the index is fresh

If files have changed since the last session, reindex before spawning:

```bash
codemogger index /Users/eshaan/projects/3Epsilon
```

The shared server picks up the updated DB automatically (it re-reads on each query).

---

## Step 3 — Spawn teammates

Now create the team and spawn agents as normal:

```
team_create → spawn_teammate (×N) → task_create → assign
```

All agents share the single codemogger server. No further setup needed.

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| Agent hangs on `codemogger_search` | codemogger server isn't running — start it with step 1 |
| `curl` returns nothing | Port 4001 blocked or supergateway crashed — restart the script |
| Search returns stale results | Reindex with step 2 |
| Port conflict | `PORT=4002 ./scripts/codemogger-server.sh` and update `.mcp.json` urls |
