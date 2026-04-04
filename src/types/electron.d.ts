export interface ArgusAPI {
  invoke(channel: string, data?: unknown): Promise<unknown>;
}

declare global {
  interface Window {
    argus: ArgusAPI;
  }
}
