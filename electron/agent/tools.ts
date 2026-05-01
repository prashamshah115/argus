import { rawQuery, getSchema, type DataPlatClient, type SchemaColumn } from '@dataplat/sdk';
import type { ToolDefinition } from './together-client.js';

const ROW_LIMIT = 200;

/**
 * Tool schemas advertised to the Together AI model. v0 ships read-only
 * ClickHouse access only.
 */
export const TOOL_DEFS: ToolDefinition[] = [
  {
    type: 'function',
    function: {
      name: 'query_clickhouse',
      description:
        'Run a read-only SQL query against the ClickHouse analytical store. ' +
        'Only SELECT / WITH / EXPLAIN are allowed. Returns up to 200 rows, plus elapsedMs and rowCount. ' +
        'Use this whenever the user asks about prices, financials, options, macro, commodities, ' +
        'dividends, splits, signals, or any tabular data.',
      parameters: {
        type: 'object',
        properties: {
          sql: {
            type: 'string',
            description: 'A read-only SQL statement. Always reference tables visible from describe_schema.',
          },
        },
        required: ['sql'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'describe_schema',
      description:
        'Return the full ClickHouse schema (table → [{column, type}, ...]). ' +
        'Call this once per session before composing nontrivial queries so you reference real columns.',
      parameters: {
        type: 'object',
        properties: {},
      },
    },
  },
];

export class ToolExecutionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ToolExecutionError';
  }
}

interface QueryResultPayload {
  rows: unknown[];
  rowCount: number;
  elapsedMs: number;
  truncated?: true;
  totalRows?: number;
}

async function runQueryClickhouse(
  client: DataPlatClient,
  args: Record<string, unknown>,
): Promise<QueryResultPayload> {
  const sql = args.sql;
  if (typeof sql !== 'string' || !sql.trim()) {
    throw new ToolExecutionError('query_clickhouse: `sql` must be a non-empty string');
  }
  const result = await rawQuery(client, sql);
  if (result.rows.length > ROW_LIMIT) {
    return {
      rows: result.rows.slice(0, ROW_LIMIT),
      rowCount: ROW_LIMIT,
      elapsedMs: result.elapsedMs,
      truncated: true,
      totalRows: result.rowCount,
    };
  }
  return {
    rows: result.rows,
    rowCount: result.rowCount,
    elapsedMs: result.elapsedMs,
  };
}

async function runDescribeSchema(
  client: DataPlatClient,
): Promise<Record<string, Array<{ column: string; type: string }>>> {
  const cols: SchemaColumn[] = await getSchema(client);
  const grouped: Record<string, Array<{ column: string; type: string }>> = {};
  for (const c of cols) {
    const list = grouped[c.table] ?? (grouped[c.table] = []);
    list.push({ column: c.name, type: c.type });
  }
  return grouped;
}

/**
 * Dispatch an LLM tool call. Throws ToolExecutionError on failure so the
 * orchestrator can serialize the error back to the model as a tool result.
 */
export async function executeToolCall(
  name: string,
  args: Record<string, unknown>,
  client: DataPlatClient,
): Promise<unknown> {
  switch (name) {
    case 'query_clickhouse':
      return runQueryClickhouse(client, args);
    case 'describe_schema':
      return runDescribeSchema(client);
    default:
      throw new ToolExecutionError(`Unknown tool: ${name}`);
  }
}
