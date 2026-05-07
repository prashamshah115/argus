import { DataPlatClient } from '@dataplat/sdk';

// Process-level singleton — one client per serverless invocation (or warm instance).
// Mirrors electron/main.ts:13-21 exactly: same env vars, same defaults, same secure logic.
let _client: DataPlatClient | null = null;

export function getClient(): DataPlatClient {
  if (_client !== null) {
    return _client;
  }

  const chPort = Number(process.env['CLICKHOUSE_PORT'] ?? 8443);
  _client = new DataPlatClient({
    host: process.env['CLICKHOUSE_HOST'] ?? 'w8zmahtlxj.us-west-2.aws.clickhouse.cloud',
    port: chPort,
    user: process.env['CLICKHOUSE_USER'] ?? 'default',
    password: process.env['CLICKHOUSE_PASSWORD'] ?? '',
    database: process.env['CLICKHOUSE_DATABASE'] ?? 'dataplat',
    secure: chPort === 8443,
  });

  return _client;
}
