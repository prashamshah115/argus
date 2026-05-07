/**
 * Shared types for the AI Agent feature.
 * Used by both the Electron main process and the React renderer.
 */

export type ChatRole = 'system' | 'user' | 'assistant' | 'tool';

export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export interface ToolResult {
  toolCallId: string;
  result?: unknown;
  error?: string;
}

/**
 * A single message in a chat conversation.
 *
 * - `assistant` messages may carry `toolCalls` when the model decided to invoke tools.
 * - `tool` messages carry `toolCallId` matching a prior assistant tool call and the
 *   stringified result in `content`.
 */
export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  toolCalls?: ToolCall[];
  toolCallId?: string;
  createdAt: number;
}

export interface Usage {
  /** Cumulative prompt tokens across every LLM call in this turn (used for cost). */
  promptTokens: number;
  /** Cumulative completion tokens across every LLM call in this turn. */
  completionTokens: number;
  /** Cumulative total tokens (prompt + completion). */
  totalTokens: number;
  /**
   * Prompt tokens of the MOST RECENT LLM call in this turn — i.e. the size of
   * the in-flight context. Use this (not promptTokens) to display "context
   * utilization" against the model's contextLength.
   */
  contextTokens: number;
  estimatedCostUsd: number;
}

export interface ModelEntry {
  id: string;
  name: string;
  family: string;
  contextLength: number;
  outputLimit: number;
  inputCostPer1M: number;
  outputCostPer1M: number;
  toolCall: boolean;
}

export interface AgentSettingsSnapshot {
  selectedModelId: string | null;
  hasApiKey: boolean;
  systemPromptOverride: string | null;
}

export interface PageContext {
  route: string;
  pathname: string;
  params: Record<string, string | undefined>;
}

/**
 * Discriminated union of all events emitted by the chat orchestrator
 * over the `argus:agent:event` channel. Every event carries the `sessionId`
 * so the renderer can correlate streams when (eventually) multiple are alive.
 *
 * `text_replace` overwrites the current assistant placeholder's content.
 * Used when the model emitted text that we later need to clean (e.g. raw
 * <tool_call>…</tool_call> blocks that streamed live before we suppressed).
 */
export type ChatStreamEvent =
  | { sessionId: string; type: 'text'; delta: string }
  | { sessionId: string; type: 'text_replace'; content: string }
  | { sessionId: string; type: 'tool_start'; toolCall: ToolCall }
  | { sessionId: string; type: 'tool_result'; toolCallId: string; result?: unknown; error?: string }
  | { sessionId: string; type: 'usage'; usage: Usage }
  | { sessionId: string; type: 'done' }
  | { sessionId: string; type: 'error'; code?: string; message: string };

export interface StartChatRequest {
  sessionId: string;
  messages: ChatMessage[];
  pageContext: PageContext;
}

export interface StartChatResponse {
  ok: true;
  sessionId: string;
}
