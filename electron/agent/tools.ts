import { rawQuery, getSchema, type DataPlatClient, type SchemaColumn } from '@dataplat/sdk';
import type { ToolDefinition } from './together-client.js';

const ROW_LIMIT = 200;

/**
 * Tool schemas advertised to the Together AI model. v0 ships read-only
 * ClickHouse access plus an inline chart renderer.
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
            description:
              'A read-only SQL statement. Always reference tables visible from describe_schema.',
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
  {
    type: 'function',
    function: {
      name: 'render_chart',
      description:
        'Render an inline chart in the chat. Call this AFTER fetching data via query_clickhouse — pass the relevant rows as `data`. ' +
        'Use whenever the user asks to plot, chart, graph, or visualize anything time-series-ish (prices, yields, volumes, ratios, etc.). ' +
        'The chart appears immediately under your previous answer; you should still narrate the chart in text. ' +
        'Prefer `line` for time series, `bar` for categorical comparisons, `area` for cumulative/stacked metrics.',
      parameters: {
        type: 'object',
        properties: {
          type: {
            type: 'string',
            enum: ['line', 'bar', 'area'],
            description: 'Chart kind.',
          },
          title: {
            type: 'string',
            description: 'Optional chart title shown above the plot.',
          },
          data: {
            type: 'array',
            description:
              'Array of points. Each item must have `x` (string or number — date strings like "2026-04-30" preferred) and `y` (number). ' +
              'For multi-series charts, also include `series` (string label). Up to 500 points.',
            items: {
              type: 'object',
              properties: {
                x: {},
                y: { type: 'number' },
                series: { type: 'string' },
              },
              required: ['x', 'y'],
            },
          },
          xLabel: { type: 'string' },
          yLabel: { type: 'string' },
          yFormat: {
            type: 'string',
            enum: ['number', 'percent', 'currency', 'compact'],
            description:
              'How to format y-axis ticks and tooltip values. ' +
              'percent: append "%" suffix WITHOUT multiplying — pass values already in percent units (4.32 → "4.32%"). ' +
              'currency: "$N" with k/M/B suffix at scale. ' +
              'compact: k/M/B suffix without "$". ' +
              'number: raw locale-formatted (default).',
          },
        },
        required: ['type', 'data'],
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

interface ChartPayload {
  type: 'line' | 'bar' | 'area';
  data: Array<{ x: unknown; y: number; series?: string }>;
}

const VALID_CHART_TYPES = new Set(['line', 'bar', 'area']);
const MAX_CHART_POINTS = 500;

function runRenderChart(args: Record<string, unknown>): { ok: true; rendered: ChartPayload['type']; points: number } {
  const type = args.type;
  if (typeof type !== 'string' || !VALID_CHART_TYPES.has(type)) {
    throw new ToolExecutionError(
      `render_chart: \`type\` must be one of: line, bar, area. Got: ${String(type)}`,
    );
  }
  const data = args.data;
  if (!Array.isArray(data) || data.length === 0) {
    throw new ToolExecutionError(
      'render_chart: `data` must be a non-empty array of { x, y } points.',
    );
  }
  if (data.length > MAX_CHART_POINTS) {
    throw new ToolExecutionError(
      `render_chart: too many points (${data.length}). Max ${MAX_CHART_POINTS}; aggregate first.`,
    );
  }
  for (let i = 0; i < Math.min(data.length, 5); i++) {
    const p = data[i];
    if (!p || typeof p !== 'object') {
      throw new ToolExecutionError(`render_chart: data[${i}] is not an object.`);
    }
    const obj = p as { x?: unknown; y?: unknown };
    if (obj.x === undefined || obj.x === null) {
      throw new ToolExecutionError(`render_chart: data[${i}].x is missing.`);
    }
    if (typeof obj.y !== 'number' || !Number.isFinite(obj.y)) {
      throw new ToolExecutionError(`render_chart: data[${i}].y must be a finite number.`);
    }
  }
  // Returns minimal confirmation; the actual chart is rendered client-side
  // by reading the tool call's `arguments` payload.
  return { ok: true, rendered: type as ChartPayload['type'], points: data.length };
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
    case 'render_chart':
      return runRenderChart(args);
    default:
      throw new ToolExecutionError(`Unknown tool: ${name}`);
  }
}
