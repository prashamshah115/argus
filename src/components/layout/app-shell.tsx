import { useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';
import { CommandPalette } from '@/components/command-palette';
import { useKeyboard } from '@/hooks/use-keyboard';

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const navigate = useNavigate();
  const [commandOpen, setCommandOpen] = useState(false);

  const openCommand = useCallback(() => setCommandOpen(true), []);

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
    ],
    [navigate],
  );

  useKeyboard(shortcuts);

  return (
    <div className="grid h-screen grid-cols-[56px_1fr] grid-rows-[48px_1fr] bg-surface-primary">
      {/* Sidebar — spans full height */}
      <div className="row-span-full">
        <Sidebar onCommandOpen={openCommand} />
      </div>

      {/* Topbar */}
      <Topbar onCommandOpen={openCommand} />

      {/* Main content */}
      <main className="overflow-hidden bg-surface-primary">
        {children}
      </main>

      {/* Command palette */}
      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
    </div>
  );
}
