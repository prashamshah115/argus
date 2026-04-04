import type { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: '56px 1fr',
      gridTemplateRows: '48px 1fr',
      height: '100vh',
      background: 'var(--bg-primary)',
    }}>
      {/* Sidebar — spans full height */}
      <div style={{ gridRow: '1 / -1' }}>
        <Sidebar />
      </div>

      {/* Topbar — draggable title bar area */}
      <Topbar />

      {/* Main content */}
      <main style={{
        overflow: 'auto',
        padding: '24px',
        background: 'var(--bg-primary)',
      }}>
        {children}
      </main>
    </div>
  );
}
