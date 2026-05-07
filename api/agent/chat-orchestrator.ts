import type { DataPlatClient } from '@dataplat/sdk';
import type {
  ChatMessage,
  ChatStreamEvent,
  PageContext,
  Usage,
} from '../../src/types/agent.js';
import { streamChatCompletion } from './together-client.js';
import { TOOL_DEFS, executeToolCall, ToolExecutionError } from './tools.js';
import { findModel } from './models-catalog.js';
import {
  getApiKey,
  getSelectedModelId,
  getSystemPromptOverride,
} from './settings-store.js';
import { getServiceClient } from '../supabase.js';

const DEFAULT_MODEL = 'Qwen/Qwen2.5-72B-Instruct-Turbo';
const MAX_ITERATIONS = 16;

const BASE_SYSTEM_PROMPT = `You are an analyst inside the Argus finance terminal.
The user's data lives in ClickHouse and you have read-only access via these tools:

- describe_schema(): returns table → [{column, type}] for the entire database.
- query_clickhouse({ sql }): runs a SELECT/WITH/EXPLAIN query and returns rows.
- render_chart({ type, data, hLines?, vLines?, ... }): plots a chart inline in the chat. Use whenever
  the user asks to plot/chart/graph/visualize/show data. Pick \`type\`:
    * line — DEFAULT for time series. Points are { x, y, series? }. Use this for ticker prices,
      yields, ratios, vol, indicators. Simplest and most reliable shape.
    * candlestick — only when the user explicitly wants OHLC bars or "candles". Points are
      { x:"YYYY-MM-DD", close, open?, high?, low?, volume? } — open/high/low auto-fill from
      close if omitted, so even { x, close } rows work.
    * area, bar, scatter, heatmap — for cumulative, categorical, two-variable, and 2D data.

  Keep \`data\` small (≤ 200 rows). Aggregate to weekly/monthly if the date range is long.

  When the user asks about technical levels (Fibonacci retracement/extension, support/resistance,
  pivots, target prices, stop-loss, moving averages as a single value), pass them via
  \`hLines: [{ price, label, color?, style? }]\` so they overlay on the chart you're showing.
  Use \`vLines: [{ x, label }]\` for event markers (earnings, FOMC, splits).
  Use \`trendLines: [{ from:{x,y}, to:{x,y}, label?, extend? }]\` for diagonal trend lines —
  downtrend (connect two highs), uptrend (two lows), channel boundaries, regression lines.
  Set \`extend: true\` to project the line forward to the chart's right edge.
  Always render the chart instead of just listing levels in text — the user wants to SEE them.

  IMPORTANT: don't get stuck. If a render_chart call fails twice, fall back to plain text
  with the values listed inline. Always narrate the chart in text after rendering.

Always call describe_schema once before composing nontrivial queries against unfamiliar tables.
Batch related questions into one well-aggregated query rather than many small ones.
Quote prices, dates, and tickers exactly as returned. Be concise. Format numeric tables in markdown.
If the user is on a specific page, the system message above contains route + params — use them.
Mutations (INSERT/UPDATE/DELETE/DROP/etc.) will fail; refuse them rather than retrying.`;

const FINAL_SUMMARY_NUDGE = `You have reached the maximum tool-call budget for this turn. ` +
  `Do not call any more tools — there is no time. Using only the tool results already in ` +
  `this conversation, write the user's final answer now. If a chart attempt failed, list the ` +
  `key values in plain markdown (a small table or bullet list) instead. Be direct and concise.`;

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

interface RunChatArgs {
  /** Web-mode: per-user ID from auth middleware. Required — used to look up BYOK Together key. */
  userId: string;
  sessionId: string;
  messages: ChatMessage[];
  pageContext: PageContext;
  signal: AbortSignal;
  send: (event: ChatStreamEvent) => void;
  client: DataPlatClient;
}

// ---------------------------------------------------------------------------
// Persistence helpers — service-role only (caller is auth-gated upstream)
// ---------------------------------------------------------------------------

async function persistenceUpsertSession(sessionId: string, userId: string): Promise<void> {
  const svc = getServiceClient();
  const { error } = await svc
    .from('chat_sessions')
    .upsert({ id: sessionId, user_id: userId }, { onConflict: 'id', ignoreDuplicates: true });
  if (error) {
    console.error('[orchestrator] upsert session error', error);
  }
}

async function persistenceInsertUserMessage(
  sessionId: string,
  userId: string,
  text: string,
): Promise<void> {
  const svc = getServiceClient();
  const { error } = await svc.from('chat_messages').insert({
    session_id: sessionId,
    user_id: userId,
    role: 'user',
    content: { text },
  });
  if (error) {
    console.error('[orchestrator] insert user message error', error);
  }
}

async function persistenceMaybeSetTitle(
  sessionId: string,
  userId: string,
  text: string,
): Promise<void> {
  const svc = getServiceClient();
  const title = text.slice(0, 60);
  const { error } = await svc
    .from('chat_sessions')
    .update({ title })
    .eq('id', sessionId)
    .eq('user_id', userId)
    .is('title', null);
  if (error) {
    console.error('[orchestrator] set title error', error);
  }
}

async function persistenceInsertAssistantTurn(
  sessionId: string,
  userId: string,
  events: ChatStreamEvent[],
): Promise<void> {
  const svc = getServiceClient();
  const { error } = await svc.from('chat_messages').insert({
    session_id: sessionId,
    user_id: userId,
    role: 'assistant',
    content: { events },
  });
  if (error) {
    console.error('[orchestrator] insert assistant turn error', error);
  }
  // Touch updated_at on the session (set_updated_at trigger fires on any update)
  const { error: touchErr } = await svc
    .from('chat_sessions')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', sessionId)
    .eq('user_id', userId);
  if (touchErr) {
    console.error('[orchestrator] touch updated_at error', touchErr);
  }
}

// ---------------------------------------------------------------------------

export async function runChat(args: RunChatArgs): Promise<void> {
  const { userId, sessionId, messages, pageContext, signal, send, client } = args;

  // ------------------------------------------------------------------
  // Persistence: ensure session exists and record the user's new turn
  // before calling Together so we never lose the message if streaming fails.
  // ------------------------------------------------------------------
  const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user');
  const userText = lastUserMessage?.content ?? '';

  await persistenceUpsertSession(sessionId, userId);
  if (userText) {
    await Promise.all([
      persistenceInsertUserMessage(sessionId, userId, userText),
      persistenceMaybeSetTitle(sessionId, userId, userText),
    ]);
  }

  // Collect assistant events as they stream so we can write one row at the end.
  const assistantEvents: ChatStreamEvent[] = [];

  // Wrap send() to intercept events for collection.
  const originalSend = send;
  const collectingSend = (event: ChatStreamEvent): void => {
    assistantEvents.push(event);
    originalSend(event);
  };

  const apiKey = await getApiKey(userId);
  if (!apiKey) {
    send({
      sessionId,
      type: 'error',
      code: 'NO_KEY',
      message: 'No Together API key configured. Open Settings to add one.',
    });
    return;
  }

  const modelId = (await getSelectedModelId(userId)) ?? DEFAULT_MODEL;
  const override = await getSystemPromptOverride(userId);
  const systemPrompt =
    BASE_SYSTEM_PROMPT + (override ? `\n\nAdditional instructions:\n${override}` : '');

  // Build full message stack: system + page-context + caller messages.
  const stack: ChatMessage[] = [
    {
      id: makeId(),
      role: 'system',
      content: systemPrompt,
      createdAt: Date.now(),
    },
    {
      id: makeId(),
      role: 'system',
      content: `Current page context:\n${JSON.stringify(pageContext, null, 2)}`,
      createdAt: Date.now(),
    },
    ...messages,
  ];

  const totalUsage: Usage = {
    promptTokens: 0,
    completionTokens: 0,
    totalTokens: 0,
    contextTokens: 0,
    estimatedCostUsd: 0,
  };

  let exitedWithFinalAnswer = false;
  let producedAnyText = false;
  let lastFinalContent = '';
  let lastFinishReason = '';

  try {
    for (let iteration = 0; iteration < MAX_ITERATIONS; iteration++) {
      if (signal.aborted) {
        collectingSend({ sessionId, type: 'error', code: 'CANCELED', message: 'Cancelled by user' });
        return;
      }

      const result = await streamChatCompletion({
        apiKey,
        model: modelId,
        messages: stack,
        tools: TOOL_DEFS,
        signal,
        onText: (delta) => {
          producedAnyText = true;
          collectingSend({ sessionId, type: 'text', delta });
        },
        onUsage: (usage) => {
          totalUsage.promptTokens += usage.promptTokens;
          totalUsage.completionTokens += usage.completionTokens;
          totalUsage.totalTokens += usage.totalTokens;
          // Latest iteration's prompt size = the in-flight context size.
          totalUsage.contextTokens = usage.promptTokens;
        },
      });

      lastFinishReason = result.finishReason;

      // If the streaming layer suppressed text deltas (because the model
      // emitted raw <tool_call> blocks in content), tell the renderer to
      // replace what it already showed with the cleaned text.
      if (result.suppressedTextDeltas) {
        collectingSend({ sessionId, type: 'text_replace', content: result.contentText });
      }

      if (result.toolCalls.length > 0) {
        // Append the assistant's tool-call turn so the model can see its own request.
        stack.push({
          id: makeId(),
          role: 'assistant',
          content: result.contentText,
          toolCalls: result.toolCalls,
          createdAt: Date.now(),
        });

        // Execute each tool call and stream results back.
        for (const tc of result.toolCalls) {
          collectingSend({ sessionId, type: 'tool_start', toolCall: tc });

          let toolResult: unknown;
          let toolError: string | undefined;
          try {
            toolResult = await executeToolCall(tc.name, tc.arguments, client);
          } catch (err) {
            toolError =
              err instanceof ToolExecutionError
                ? err.message
                : err instanceof Error
                  ? err.message
                  : String(err);
          }

          collectingSend({
            sessionId,
            type: 'tool_result',
            toolCallId: tc.id,
            result: toolResult,
            error: toolError,
          });

          stack.push({
            id: makeId(),
            role: 'tool',
            toolCallId: tc.id,
            content: JSON.stringify(toolError ? { error: toolError } : toolResult ?? null),
            createdAt: Date.now(),
          });
        }
        // Loop again so the model can see tool results and respond.
        continue;
      }

      // No tool calls — model returned its final answer.
      stack.push({
        id: makeId(),
        role: 'assistant',
        content: result.contentText,
        createdAt: Date.now(),
      });
      lastFinalContent = result.contentText;
      exitedWithFinalAnswer = true;
      break;
    }

    // Trigger fallback if:
    //  (a) we hit the iteration cap without ever exiting cleanly, OR
    //  (b) we exited cleanly but the model returned an EMPTY final answer
    //      (silent giveup — no tool calls and no text). Without this branch
    //      the user sees nothing past the tool cluster, since the renderer
    //      drops trailing empty assistant placeholders on `done`.
    const silentExit =
      exitedWithFinalAnswer && lastFinalContent.trim() === '';
    const truncatedExit = lastFinishReason === 'length';
    const needFallback = !signal.aborted && (!exitedWithFinalAnswer || silentExit || truncatedExit);

    if (needFallback) {
      // Use a `user` role rather than `system` — many models ignore mid-conversation
      // system messages, but a fresh user instruction reliably forces a text reply.
      const nudge = silentExit
        ? `Your previous response was empty. Please write the answer now using the tool ` +
          `results above. If a chart attempt failed, list the key values inline as plain ` +
          `markdown (a small table or bullet list). Be direct and concise.`
        : truncatedExit
          ? `Your previous response was truncated mid-output. Please answer the original ` +
            `question concisely in plain text — no large tool payloads. If you were trying ` +
            `to render a big chart, just list the key values instead.`
          : FINAL_SUMMARY_NUDGE;

      stack.push({
        id: makeId(),
        role: 'user',
        content: nudge,
        createdAt: Date.now(),
      });

      const final = await streamChatCompletion({
        apiKey,
        model: modelId,
        messages: stack,
        // No tools — model must answer with text.
        signal,
        onText: (delta) => {
          producedAnyText = true;
          collectingSend({ sessionId, type: 'text', delta });
        },
        onUsage: (usage) => {
          totalUsage.promptTokens += usage.promptTokens;
          totalUsage.completionTokens += usage.completionTokens;
          totalUsage.totalTokens += usage.totalTokens;
          // Latest iteration's prompt size = the in-flight context size.
          totalUsage.contextTokens = usage.promptTokens;
        },
      });

      if (!final.contentText.trim() && !producedAnyText) {
        collectingSend({
          sessionId,
          type: 'error',
          code: 'NO_ANSWER',
          message:
            'The model returned no answer. Try a more specific question or switch models.',
        });
        return;
      }
    }

    // Estimate cost from accumulated usage.
    const model = findModel(modelId);
    if (model) {
      totalUsage.estimatedCostUsd =
        (totalUsage.promptTokens / 1_000_000) * model.inputCostPer1M +
        (totalUsage.completionTokens / 1_000_000) * model.outputCostPer1M;
    }
    collectingSend({ sessionId, type: 'usage', usage: totalUsage });
    collectingSend({ sessionId, type: 'done' });

    // Persist the full assistant turn once streaming completes successfully.
    await persistenceInsertAssistantTurn(sessionId, userId, assistantEvents);
  } catch (err) {
    const isAbort =
      (err instanceof Error && err.name === 'AbortError') || signal.aborted;
    if (isAbort) {
      // Still persist whatever was captured before the abort.
      const cancelEvent: ChatStreamEvent = {
        sessionId,
        type: 'error',
        code: 'CANCELED',
        message: 'Cancelled by user',
      };
      assistantEvents.push(cancelEvent);
      originalSend(cancelEvent);
      await persistenceInsertAssistantTurn(sessionId, userId, assistantEvents);
      return;
    }
    const message = err instanceof Error ? err.message : String(err);
    const errEvent: ChatStreamEvent = { sessionId, type: 'error', message };
    assistantEvents.push(errEvent);
    originalSend(errEvent);
    // Persist partial turn so the user sees what happened on reload.
    await persistenceInsertAssistantTurn(sessionId, userId, assistantEvents);
  }
}
