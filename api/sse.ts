import type { ChatStreamEvent } from '../src/types/agent.js';

/**
 * Serialize a ChatStreamEvent as a single SSE data frame.
 * Format: `data: <json>\n\n`
 */
export function toSSEFrame(event: ChatStreamEvent): string {
  return `data: ${JSON.stringify(event)}\n\n`;
}

export interface SSEStream {
  /** The ReadableStream to set as the HTTP response body. */
  stream: ReadableStream<Uint8Array>;
  /** Write an event to the stream. No-op after close(). */
  send: (event: ChatStreamEvent) => void;
  /** Terminate the stream. Safe to call multiple times. */
  close: () => void;
}

/**
 * Create a streaming SSE response helper.
 *
 * Usage:
 *   const { stream, send, close } = createSSEStream();
 *   // start async work that calls send(...) over time
 *   return new Response(stream, { headers: { 'Content-Type': 'text/event-stream' } });
 */
export function createSSEStream(): SSEStream {
  const encoder = new TextEncoder();
  let controller: ReadableStreamDefaultController<Uint8Array> | null = null;
  let closed = false;

  const stream = new ReadableStream<Uint8Array>({
    start(ctrl) {
      controller = ctrl;
    },
    cancel() {
      closed = true;
      controller = null;
    },
  });

  function send(event: ChatStreamEvent): void {
    if (closed || !controller) return;
    try {
      controller.enqueue(encoder.encode(toSSEFrame(event)));
    } catch {
      // Stream already cancelled (e.g. client disconnected). Ignore.
      closed = true;
    }
  }

  function close(): void {
    if (closed || !controller) return;
    closed = true;
    try {
      controller.close();
    } catch {
      // Already closed — ignore.
    }
    controller = null;
  }

  return { stream, send, close };
}
