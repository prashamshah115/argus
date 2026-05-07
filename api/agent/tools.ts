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
        'Use whenever the user asks to plot, chart, graph, visualize, or "show" data. ' +
        'Always narrate the chart in text after rendering. Up to 500 points.\n\n' +
        'Pick `type` based on the question:\n' +
        '- `line`: time series (prices, yields, vol, ratios over time).\n' +
        '- `area`: cumulative/stacked metrics over time.\n' +
        '- `bar`: categorical comparisons (sector returns, top movers, ranked tickers).\n' +
        '- `scatter`: relationships between two numeric variables (P/E vs return, beta vs vol).\n' +
        '- `candlestick`: OHLC price data (single ticker, daily/intraday bars).\n' +
        '- `heatmap`: 2D matrix (correlation matrix, sector × week returns, OI by strike × expiry).',
      parameters: {
        type: 'object',
        properties: {
          type: {
            type: 'string',
            enum: ['line', 'bar', 'area', 'scatter', 'candlestick', 'heatmap'],
            description: 'Chart kind.',
          },
          title: {
            type: 'string',
            description: 'Optional chart title shown above the plot.',
          },
          data: {
            type: 'array',
            description:
              'Shape depends on `type`:\n' +
              '- line | area | bar: each item = { x: string|number, y: number, series?: string }. ' +
              'Date strings like "2026-04-30" preferred for x. Add `series` for multi-series.\n' +
              '- scatter: each item = { x: number, y: number, series?: string, label?: string }. ' +
              'X is numeric (not a date). `label` shows in tooltip if present.\n' +
              '- candlestick: each item = { x: "YYYY-MM-DD", open, high, low, close, volume? }. ' +
              'Single series only. Sorted ascending by date.\n' +
              '- heatmap: each item = { x: string, y: string, value: number }. ' +
              'X = column label, y = row label. Cells colored on a diverging red→neutral→green scale ' +
              'when min<0<max, otherwise sequential.',
            items: { type: 'object' },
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
              'number: raw locale-formatted (default). Ignored for candlestick (always currency-ish) and heatmap (uses cell value as-is).',
          },
          hLines: {
            type: 'array',
            description:
              'Optional horizontal reference lines overlaid on the chart. ' +
              'Use for Fibonacci levels, support/resistance, moving averages, target prices, stop-loss, ' +
              'or any technical level you mention in text. Each line shows up with a labeled tag on the right edge. ' +
              'Works for line/area/bar/scatter/candlestick (ignored for heatmap).',
            items: {
              type: 'object',
              properties: {
                price: { type: 'number', description: 'Y-axis value to draw the line at.' },
                label: { type: 'string', description: 'Short label, e.g. "0.618 fib", "R1 658.40", "200 SMA".' },
                color: {
                  type: 'string',
                  description:
                    'Optional hex color (e.g. "#34d399"). If omitted, cycles through chart palette.',
                },
                style: {
                  type: 'string',
                  enum: ['solid', 'dashed'],
                  description: 'Line style (default: dashed).',
                },
              },
              required: ['price', 'label'],
            },
          },
          vLines: {
            type: 'array',
            description:
              'Optional vertical reference lines (event markers — earnings, FOMC, splits, anomaly dates). ' +
              'Each item must reference an x value present in `data`. Works for line/area/bar/candlestick.',
            items: {
              type: 'object',
              properties: {
                x: { description: 'x value matching one in `data` (date string or number).' },
                label: { type: 'string' },
                color: { type: 'string' },
                style: { type: 'string', enum: ['solid', 'dashed'] },
              },
              required: ['x', 'label'],
            },
          },
          trendLines: {
            type: 'array',
            description:
              'Optional diagonal trend lines connecting two (x, y) anchors. ' +
              'Use for downtrend lines (connect two swing highs), uptrend lines (two lows), ' +
              'channel boundaries, regression lines, or any "from A to B" annotation. ' +
              'Set `extend: true` to project the line forward to the right edge of the chart.',
            items: {
              type: 'object',
              properties: {
                from: {
                  type: 'object',
                  description: 'Start anchor.',
                  properties: {
                    x: { description: 'x value (date string or number).' },
                    y: { type: 'number' },
                  },
                  required: ['x', 'y'],
                },
                to: {
                  type: 'object',
                  description: 'End anchor.',
                  properties: {
                    x: { description: 'x value (date string or number).' },
                    y: { type: 'number' },
                  },
                  required: ['x', 'y'],
                },
                label: { type: 'string' },
                color: { type: 'string' },
                style: { type: 'string', enum: ['solid', 'dashed'] },
                extend: {
                  type: 'boolean',
                  description: 'Extend the line forward to the chart\'s right edge (default: false).',
                },
              },
              required: ['from', 'to'],
            },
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

type ChartType = 'line' | 'bar' | 'area' | 'scatter' | 'candlestick' | 'heatmap';

const VALID_CHART_TYPES = new Set<ChartType>([
  'line',
  'bar',
  'area',
  'scatter',
  'candlestick',
  'heatmap',
]);
// Tightened from 500: models stall when emitting ~10k tokens of JSON tool args.
// 200 daily bars = ~9 months which is plenty for inline chat charts.
const MAX_CHART_POINTS = 200;

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

/**
 * Coerce candlestick rows into full OHLC. If only `close` (or `value`) is
 * present, fill open/high/low with the same value so the chart still renders
 * (as a flat tick) instead of failing validation. Models often have only one
 * price column and would otherwise iterate-and-fail repeatedly.
 */
function normalizeCandle(p: Record<string, unknown>): Record<string, unknown> {
  const close =
    isFiniteNumber(p.close)
      ? p.close
      : isFiniteNumber(p.value)
        ? p.value
        : isFiniteNumber(p.y)
          ? p.y
          : undefined;
  if (!isFiniteNumber(close)) return p;
  const open = isFiniteNumber(p.open) ? p.open : close;
  const high = isFiniteNumber(p.high) ? p.high : Math.max(open, close);
  const low = isFiniteNumber(p.low) ? p.low : Math.min(open, close);
  return { ...p, open, high, low, close };
}

function runRenderChart(
  args: Record<string, unknown>,
): { ok: true; rendered: ChartType; points: number } {
  const type = args.type;
  if (typeof type !== 'string' || !VALID_CHART_TYPES.has(type as ChartType)) {
    throw new ToolExecutionError(
      `render_chart: \`type\` must be one of: line, bar, area, scatter, candlestick, heatmap. Got: ${String(type)}`,
    );
  }
  const data = args.data;
  if (!Array.isArray(data) || data.length === 0) {
    throw new ToolExecutionError('render_chart: `data` must be a non-empty array.');
  }
  if (data.length > MAX_CHART_POINTS) {
    throw new ToolExecutionError(
      `render_chart: too many points (${data.length}). Max ${MAX_CHART_POINTS}; aggregate by week/month or shorten the date range.`,
    );
  }

  // Mutate candle rows in place to fill missing OHL fields. Cheap; happens once.
  if ((type as ChartType) === 'candlestick') {
    for (let i = 0; i < data.length; i++) {
      const p = data[i];
      if (p && typeof p === 'object') {
        data[i] = normalizeCandle(p as Record<string, unknown>);
      }
    }
  }

  // Sample a few items and validate the shape based on `type`.
  const sample = data.slice(0, 5);
  for (let i = 0; i < sample.length; i++) {
    const p = sample[i];
    if (!p || typeof p !== 'object') {
      throw new ToolExecutionError(`render_chart: data[${i}] is not an object.`);
    }
    const obj = p as Record<string, unknown>;

    switch (type as ChartType) {
      case 'candlestick':
        if (typeof obj.x !== 'string') {
          throw new ToolExecutionError(
            `render_chart[candlestick]: data[${i}].x must be a date string. ` +
              `If you only have a single price column (e.g. close), pass it as \`close\` ` +
              `and open/high/low will be auto-filled. Or use type="line" instead.`,
          );
        }
        if (!isFiniteNumber(obj.close)) {
          throw new ToolExecutionError(
            `render_chart[candlestick]: data[${i}].close is required. ` +
              `Pass at minimum { x, close } per row — open/high/low will auto-fill from close.`,
          );
        }
        break;
      case 'heatmap':
        if (typeof obj.x !== 'string' || typeof obj.y !== 'string') {
          throw new ToolExecutionError(
            `render_chart[heatmap]: data[${i}].x and .y must be string labels.`,
          );
        }
        if (!isFiniteNumber(obj.value)) {
          throw new ToolExecutionError(
            `render_chart[heatmap]: data[${i}].value must be a finite number.`,
          );
        }
        break;
      case 'scatter':
        if (!isFiniteNumber(obj.x) || !isFiniteNumber(obj.y)) {
          throw new ToolExecutionError(
            `render_chart[scatter]: data[${i}].x and .y must be finite numbers.`,
          );
        }
        break;
      case 'line':
      case 'area':
      case 'bar':
      default:
        if (obj.x === undefined || obj.x === null) {
          throw new ToolExecutionError(
            `render_chart[${String(type)}]: data[${i}].x is missing.`,
          );
        }
        if (!isFiniteNumber(obj.y)) {
          throw new ToolExecutionError(
            `render_chart[${String(type)}]: data[${i}].y must be a finite number.`,
          );
        }
        break;
    }
  }

  // Validate optional overlays (hLines / vLines).
  const hLines = (args as { hLines?: unknown }).hLines;
  if (hLines !== undefined) {
    if (!Array.isArray(hLines)) {
      throw new ToolExecutionError('render_chart: `hLines` must be an array.');
    }
    for (let i = 0; i < hLines.length; i++) {
      const h = hLines[i] as { price?: unknown; label?: unknown };
      if (!isFiniteNumber(h?.price)) {
        throw new ToolExecutionError(`render_chart: hLines[${i}].price must be a finite number.`);
      }
      if (typeof h?.label !== 'string') {
        throw new ToolExecutionError(`render_chart: hLines[${i}].label must be a string.`);
      }
    }
  }
  const vLines = (args as { vLines?: unknown }).vLines;
  if (vLines !== undefined) {
    if (!Array.isArray(vLines)) {
      throw new ToolExecutionError('render_chart: `vLines` must be an array.');
    }
    for (let i = 0; i < vLines.length; i++) {
      const v = vLines[i] as { x?: unknown; label?: unknown };
      if (v?.x === undefined || v?.x === null) {
        throw new ToolExecutionError(`render_chart: vLines[${i}].x is required.`);
      }
      if (typeof v?.label !== 'string') {
        throw new ToolExecutionError(`render_chart: vLines[${i}].label must be a string.`);
      }
    }
  }

  const trendLines = (args as { trendLines?: unknown }).trendLines;
  if (trendLines !== undefined) {
    if (!Array.isArray(trendLines)) {
      throw new ToolExecutionError('render_chart: `trendLines` must be an array.');
    }
    for (let i = 0; i < trendLines.length; i++) {
      const t = trendLines[i] as {
        from?: { x?: unknown; y?: unknown };
        to?: { x?: unknown; y?: unknown };
      };
      if (!t?.from || !t?.to) {
        throw new ToolExecutionError(
          `render_chart: trendLines[${i}] must have both \`from\` and \`to\` anchors.`,
        );
      }
      if (t.from.x === undefined || t.from.x === null || !isFiniteNumber(t.from.y)) {
        throw new ToolExecutionError(
          `render_chart: trendLines[${i}].from must be { x, y:number }.`,
        );
      }
      if (t.to.x === undefined || t.to.x === null || !isFiniteNumber(t.to.y)) {
        throw new ToolExecutionError(
          `render_chart: trendLines[${i}].to must be { x, y:number }.`,
        );
      }
    }
  }

  return { ok: true, rendered: type as ChartType, points: data.length };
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
