# Argus — Financial Data Explorer
# Install just: https://github.com/casey/just

set dotenv-load

# ── Development ─────────────────────────────────────────────────────

# Start full dev stack: Vite + Electron.
# vite-plugin-electron/simple auto-builds electron/main.ts + electron/preload.ts
# and launches Electron pointed at the Vite dev server. Single command, single
# terminal. Edits to electron/* files trigger a main-process rebuild + restart.
dev:
    npx vite

# Start Vite dev server only (no Electron — opens in browser)
dev-web:
    npx vite --host

# ── Build ───────────────────────────────────────────────────────────

# Full build: typecheck + frontend + electron
build:
    npx tsc --noEmit
    npx tsc -p tsconfig.electron.json --noEmit
    npx vite build

# Build frontend only
build-frontend:
    npx vite build

# ── Type Checking ───────────────────────────────────────────────────

# Typecheck everything (frontend + electron)
typecheck:
    npx tsc --noEmit
    npx tsc -p tsconfig.electron.json --noEmit

# Typecheck frontend only
typecheck-frontend:
    npx tsc --noEmit

# Typecheck electron only
typecheck-electron:
    npx tsc -p tsconfig.electron.json --noEmit

# ── SDK ─────────────────────────────────────────────────────────────

# Build the DataPlat SDK
sdk-build:
    cd ../argus-dataplat/sdk && npx tsc

# Typecheck the DataPlat SDK
sdk-typecheck:
    cd ../argus-dataplat/sdk && npx tsc --noEmit

# Test SDK against live ClickHouse
sdk-test:
    cd ../argus-dataplat/sdk && node -e " \
      import { DataPlatClient, getOHLCV, getLatestPrices, getSectors } from './dist/index.js'; \
      const c = new DataPlatClient({ \
        host: process.env.CLICKHOUSE_HOST, \
        port: Number(process.env.CLICKHOUSE_PORT), \
        user: process.env.CLICKHOUSE_USER, \
        password: process.env.CLICKHOUSE_PASSWORD, \
        database: process.env.CLICKHOUSE_DATABASE, \
        secure: true, \
      }); \
      console.log('ping:', await c.ping()); \
      const bars = await getOHLCV(c, { ticker: 'AAPL', interval: '1d', start: '2026-03-25' }); \
      console.log('AAPL daily bars:', bars.length); \
      const prices = await getLatestPrices(c, ['AAPL', 'MSFT', 'NVDA']); \
      console.log('latest:', prices.map(p => p.ticker + '=' + p.close)); \
    "

# ── Packaging ───────────────────────────────────────────────────────

# Package as Electron app
package:
    just build
    npx electron-forge package

# Package as macOS DMG
make:
    just build
    npx electron-forge make

# ── Utilities ───────────────────────────────────────────────────────

# Check ClickHouse connection
ping:
    #!/usr/bin/env bash
    PROTO="http"
    [[ "$CLICKHOUSE_HOST" == *".clickhouse.cloud"* || "${CLICKHOUSE_PORT:-8123}" == "8443" ]] && PROTO="https"
    curl -sS "${PROTO}://${CLICKHOUSE_HOST:-localhost}:${CLICKHOUSE_PORT:-8123}/ping" \
        && echo " ClickHouse is up" || echo " ClickHouse is down"

# Show ClickHouse table stats
db-stats:
    #!/usr/bin/env bash
    PROTO="http"
    [[ "$CLICKHOUSE_HOST" == *".clickhouse.cloud"* || "${CLICKHOUSE_PORT:-8123}" == "8443" ]] && PROTO="https"
    curl -s "${PROTO}://${CLICKHOUSE_HOST:-localhost}:${CLICKHOUSE_PORT:-8123}/" \
        --user "${CLICKHOUSE_USER:-default}:${CLICKHOUSE_PASSWORD}" \
        -d "SELECT name, formatReadableQuantity(total_rows) AS rows, formatReadableSize(total_bytes) AS size \
            FROM system.tables \
            WHERE database = '${CLICKHOUSE_DATABASE:-default}' AND total_rows > 0 \
            ORDER BY total_rows DESC \
            FORMAT PrettyCompact"

# Install all dependencies (app + SDK)
setup:
    cd ../argus-dataplat/sdk && npm install
    npm install

# Remove build artifacts
clean:
    rm -rf dist dist-electron node_modules
    cd ../argus-dataplat/sdk && rm -rf dist node_modules

# Typecheck + build everything (SDK + app)
all:
    just sdk-build
    just build
