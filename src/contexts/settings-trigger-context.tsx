import { createContext, useContext, type ReactNode } from 'react';

/**
 * Tiny context for "open the settings modal" — provided by AppShell, consumed by
 * any surface that needs a way to surface Settings (chat dock, chat page, etc.).
 *
 * Kept separate from ChatContext so non-chat surfaces (sidebar gear, command
 * palette) can also use the same trigger without coupling to chat state.
 */
const Ctx = createContext<(() => void) | null>(null);

export function SettingsTriggerProvider({
  open,
  children,
}: {
  open: () => void;
  children: ReactNode;
}) {
  return <Ctx.Provider value={open}>{children}</Ctx.Provider>;
}

export function useOpenSettings(): () => void {
  return useContext(Ctx) ?? (() => {});
}
