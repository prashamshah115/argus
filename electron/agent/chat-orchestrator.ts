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

const DEFAULT_MODEL = 'Qwen/Qwen2.5-72B-Instruct-Turbo';
const MAX_ITERATIONS = 8;

const BASE_SYSTEM_PROMPT = `You are an analyst inside the Argus finance terminal.
The user's data lives in ClickHouse and you have read-only access via two tools:
- describe_schema(): returns table → [{column, type}] for the entire database.
- query_clickhouse({ sql }): runs a SELECT/WITH/EXPLAIN query and returns rows.

Always call describe_schema before composing nontrivial queries against unfamiliar tables.
Quote prices, dates, and tickers exactly as returned. Be concise. Format numeric tables in markdown.
If the user is on a specific page, the system message above contains route + params — use them.
Mutations (INSERT/UPDATE/DELETE/DROP/etc.) will fail; refuse them rather than retrying.`;

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

interface RunChatArgs {
  sessionId: string;
  messages: ChatMessage[];
  pageContext: PageContext;
  signal: AbortSignal;
  send: (event: ChatStreamEvent) => void;
  client: DataPlatClient;
}

export async function runChat(args: RunChatArgs): Promise<void> {
  const { sessionId, messages, pageContext, signal, send, client } = args;

  const apiKey = getApiKey();
  if (!apiKey) {
    send({
      sessionId,
      type: 'error',
      code: 'NO_KEY',
      message: 'No Together API key configured. Open Settings to add one.',
    });
    return;
  }

  const modelId = getSelectedModelId() ?? DEFAULT_MODEL;
  const override = getSystemPromptOverride();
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
    estimatedCostUsd: 0,
  };

  try {
    for (let iteration = 0; iteration < MAX_ITERATIONS; iteration++) {
      if (signal.aborted) {
        send({ sessionId, type: 'error', code: 'CANCELED', message: 'Cancelled by user' });
        return;
      }

      const result = await streamChatCompletion({
        apiKey,
        model: modelId,
        messages: stack,
        tools: TOOL_DEFS,
        signal,
        onText: (delta) => send({ sessionId, type: 'text', delta }),
        onUsage: (usage) => {
          totalUsage.promptTokens += usage.promptTokens;
          totalUsage.completionTokens += usage.completionTokens;
          totalUsage.totalTokens += usage.totalTokens;
        },
      });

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
          send({ sessionId, type: 'tool_start', toolCall: tc });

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

          send({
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
      break;
    }

    // Estimate cost from accumulated usage.
    const model = findModel(modelId);
    if (model) {
      totalUsage.estimatedCostUsd =
        (totalUsage.promptTokens / 1_000_000) * model.inputCostPer1M +
        (totalUsage.completionTokens / 1_000_000) * model.outputCostPer1M;
    }
    send({ sessionId, type: 'usage', usage: totalUsage });
    send({ sessionId, type: 'done' });
  } catch (err) {
    const isAbort =
      (err instanceof Error && err.name === 'AbortError') || signal.aborted;
    if (isAbort) {
      send({ sessionId, type: 'error', code: 'CANCELED', message: 'Cancelled by user' });
      return;
    }
    const message = err instanceof Error ? err.message : String(err);
    send({ sessionId, type: 'error', message });
  }
}
