import { useCallback, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';
import { CommandPalette } from '@/components/command-palette';
import { ChatShell } from '@/components/chat/chat-shell';
import { SettingsModal } from '@/components/settings/settings-modal';
import { ChatProvider, useChatContext } from '@/contexts/chat-context';
import { SettingsTriggerProvider } from '@/contexts/settings-trigger-context';
import { useKeyboard } from '@/hooks/use-keyboard';

const PANEL_WIDTH_PX = 420;

interface AppShellProps {
  children: React.ReactNode;
}

interface InnerProps {
  children: React.ReactNode;
  onOpenSettings: () => void;
}

/**
 * Inner shell — lives inside ChatProvider so it can read chat state
 * (panelOpen + togglePanel) for shortcuts and the topbar toggle.
 *
 * Layout: 3-column grid, animating the third column between 0 and PANEL_WIDTH_PX
 * so the chat dock pushes main content rather than overlaying it.
 *
 * Each child uses EXPLICIT col-start / row-start placement — relying on auto-flow
 * with a row-span-full sidebar + a row-span-full aside breaks unpredictably.
 */
function AppShellInner({ children, onOpenSettings }: InnerProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const chat = useChatContext();
  const [commandOpen, setCommandOpen] = useState(false);

  const openCommand = useCallback(() => setCommandOpen(true), []);

  // On the dedicated /chat page the dock is redundant — collapse it so the page
  // takes the full width and we don't render two ChatShells side-by-side.
  const onChatPage = location.pathname === '/chat';
  const dockExpanded = chat.panelOpen && !onChatPage;

  const shortcuts = useMemo(
    () => [
      { key: 'k', meta: true, handler: () => setCommandOpen((v) => !v) },
      { key: '1', meta: true, handler: () => navigate('/') },
      { key: '2', meta: true, handler: () => navigate('/screener') },
      { key: '3', meta: true, handler: () => navigate('/options/SPY') },
      { key: '4', meta: true, handler: () => navigate('/compare') },
      { key: '5', meta: true, handler: () => navigate('/macro') },
      { key: '6', meta: true, handler: () => navigate('/commodities') },
      { key: '7', meta: true, handler: () => navigate('/signals') },
      { key: '8', meta: true, handler: () => navigate('/rotation') },
      { key: '0', meta: true, handler: () => navigate('/chat') },
      { key: '.', meta: true, handler: () => chat.togglePanel() },
      { key: ',', meta: true, handler: onOpenSettings },
    ],
    [navigate, chat, onOpenSettings],
  );

  useKeyboard(shortcuts);

  return (
    <div
      className="grid h-screen grid-rows-[48px_1fr] bg-surface-primary"
      style={{
        gridTemplateColumns: dockExpanded
          ? `56px minmax(0, 1fr) ${PANEL_WIDTH_PX}px`
          : '56px minmax(0, 1fr) 0px',
        transition: 'grid-template-columns 200ms ease-out',
      }}
    >
      {/* Sidebar — col 1, spans both rows */}
      <div className="col-start-1 row-start-1 row-span-2">
        <Sidebar onCommandOpen={openCommand} onOpenSettings={onOpenSettings} />
      </div>

      {/* Topbar — col 2, row 1 */}
      <div className="col-start-2 row-start-1">
        <Topbar onCommandOpen={openCommand} />
      </div>

      {/* Main content — col 2, row 2 */}
      <main className="col-start-2 row-start-2 overflow-hidden bg-surface-primary">
        {children}
      </main>

      {/* Chat dock — col 3, spans both rows. Inner div is fixed width so the chat
          layout doesn't reflow as the column shrinks to 0. */}
      <aside
        aria-hidden={!dockExpanded}
        className="col-start-3 row-start-1 row-span-2 overflow-hidden border-l border-border-subtle bg-surface-primary"
      >
        <div style={{ width: PANEL_WIDTH_PX }} className="h-full">
          <ChatShell
            variant="dock"
            onOpenSettings={onOpenSettings}
            onClose={chat.closePanel}
          />
        </div>
      </aside>

      {/* Command palette */}
      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
    </div>
  );
}

export function AppShell({ children }: AppShellProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const onOpenSettings = useCallback(() => setSettingsOpen(true), []);

  return (
    <ChatProvider>
      <SettingsTriggerProvider open={onOpenSettings}>
        <AppShellInner onOpenSettings={onOpenSettings}>{children}</AppShellInner>
        <SettingsModal open={settingsOpen} onOpenChange={setSettingsOpen} />
      </SettingsTriggerProvider>
    </ChatProvider>
  );
}
