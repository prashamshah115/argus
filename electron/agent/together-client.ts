import type { ChatMessage, ToolCall } from '../../src/types/agent.js';

const TOGETHER_BASE_URL = 'https://api.together.xyz/v1/chat/completions';

/**
 * Together AI tool definition (OpenAI-compatible shape).
 */
export interface ToolDefinition {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: {
      type: 'object';
      properties: Record<string, unknown>;
      required?: string[];
    };
  };
}

interface TogetherMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  tool_calls?: Array<{
    id: string;
    type: 'function';
    function: { name: string; arguments: string };
  }>;
  tool_call_id?: string;
}

interface StreamChoice {
  index?: number;
  delta?: {
    content?: string;
    tool_calls?: Array<{
      index: number;
      id?: string;
      type?: 'function';
      function?: { name?: string; arguments?: string };
    }>;
  };
  finish_reason?: string | null;
}

interface StreamChunk {
  choices?: StreamChoice[];
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
}

export interface StreamChatCompletionParams {
  apiKey: string;
  model: string;
  messages: ChatMessage[];
  tools?: ToolDefinition[];
  signal?: AbortSignal;
  onText?: (delta: string) => void;
  onToolCallDelta?: (index: number, partial: Partial<ToolCall>) => void;
  onUsage?: (usage: { promptTokens: number; completionTokens: number; totalTokens: number }) => void;
}

export interface StreamChatCompletionResult {
  contentText: string;
  toolCalls: ToolCall[];
  finishReason: string;
  usage?: { promptTokens: number; completionTokens: number; totalTokens: number };
}

/**
 * Convert our internal ChatMessage shape to the Together / OpenAI wire shape.
 */
function toWireMessages(messages: ChatMessage[]): TogetherMessage[] {
  return messages.map((m) => {
    const wire: TogetherMessage = { role: m.role, content: m.content };
    if (m.toolCalls && m.toolCalls.length > 0) {
      wire.tool_calls = m.toolCalls.map((tc) => ({
        id: tc.id,
        type: 'function',
        function: { name: tc.name, arguments: JSON.stringify(tc.arguments ?? {}) },
      }));
    }
    if (m.toolCallId) {
      wire.tool_call_id = m.toolCallId;
    }
    return wire;
  });
}

/**
 * Stream a chat completion from Together AI. Aggregates streamed text and
 * tool-call deltas (Together emits arguments as partial JSON across chunks).
 *
 * Honors AbortSignal. Throws on HTTP failure.
 */
export async function streamChatCompletion(
  params: StreamChatCompletionParams,
): Promise<StreamChatCompletionResult> {
  const { apiKey, model, messages, tools, signal, onText, onToolCallDelta, onUsage } = params;

  const body: Record<string, unknown> = {
    model,
    messages: toWireMessages(messages),
    stream: true,
    stream_options: { include_usage: true },
  };
  if (tools && tools.length > 0) {
    body.tools = tools;
    body.tool_choice = 'auto';
  }

  const response = await fetch(TOGETHER_BASE_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    body: JSON.stringify(body),
    signal,
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`Together API ${response.status}: ${text || response.statusText}`);
  }
  if (!response.body) {
    throw new Error('Together API returned no response body');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');

  let buffer = '';
  let contentText = '';
  let finishReason = '';
  let usage: StreamChatCompletionResult['usage'] | undefined;

  // index → partial tool call (arguments accumulate as a string until we JSON-parse at the end)
  const toolCallParts = new Map<
    number,
    { id: string; name: string; argumentsRaw: string }
  >();

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      // SSE events are separated by \n\n. Process whole events; keep the partial tail.
      let sepIndex: number;
      while ((sepIndex = buffer.indexOf('\n\n')) !== -1) {
        const rawEvent = buffer.slice(0, sepIndex);
        buffer = buffer.slice(sepIndex + 2);
        const dataLines = rawEvent
          .split('\n')
          .filter((l) => l.startsWith('data:'))
          .map((l) => l.slice(5).trim());
        for (const data of dataLines) {
          if (!data || data === '[DONE]') continue;
          let chunk: StreamChunk;
          try {
            chunk = JSON.parse(data) as StreamChunk;
          } catch {
            // Ignore malformed chunks rather than aborting the whole stream.
            continue;
          }

          const choice = chunk.choices?.[0];
          if (choice?.delta?.content) {
            contentText += choice.delta.content;
            onText?.(choice.delta.content);
          }
          if (choice?.delta?.tool_calls) {
            for (const tcDelta of choice.delta.tool_calls) {
              const idx = tcDelta.index;
              const existing = toolCallParts.get(idx) ?? {
                id: '',
                name: '',
                argumentsRaw: '',
              };
              if (tcDelta.id) existing.id = tcDelta.id;
              if (tcDelta.function?.name) existing.name = tcDelta.function.name;
              if (tcDelta.function?.arguments) {
                existing.argumentsRaw += tcDelta.function.arguments;
              }
              toolCallParts.set(idx, existing);
              onToolCallDelta?.(idx, {
                id: existing.id || undefined,
                name: existing.name || undefined,
              });
            }
          }
          if (choice?.finish_reason) {
            finishReason = choice.finish_reason;
          }
          if (chunk.usage) {
            usage = {
              promptTokens: chunk.usage.prompt_tokens ?? 0,
              completionTokens: chunk.usage.completion_tokens ?? 0,
              totalTokens: chunk.usage.total_tokens ?? 0,
            };
            onUsage?.(usage);
          }
        }
      }
    }
  } finally {
    reader.releaseLock();
  }

  // Assemble final tool calls — parse the accumulated argument JSON.
  const toolCalls: ToolCall[] = [];
  const sortedIndices = [...toolCallParts.keys()].sort((a, b) => a - b);
  for (const idx of sortedIndices) {
    const part = toolCallParts.get(idx);
    if (!part) continue;
    let parsed: Record<string, unknown> = {};
    if (part.argumentsRaw) {
      try {
        parsed = JSON.parse(part.argumentsRaw) as Record<string, unknown>;
      } catch {
        // Leave args empty; downstream tool handler will fail with a clean error.
        parsed = { __raw: part.argumentsRaw };
      }
    }
    toolCalls.push({
      id: part.id || `call_${idx}`,
      name: part.name,
      arguments: parsed,
    });
  }

  return { contentText, toolCalls, finishReason, usage };
}
