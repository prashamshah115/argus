export interface ArgusAPI {
  invoke(channel: string, data?: unknown): Promise<unknown>;
  subscribe(channel: string, listener: (payload: unknown) => void): () => void;
}

declare global {
  interface Window {
    argus: ArgusAPI;
  }
}
