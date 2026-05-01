import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Command } from 'cmdk';
import {
  LayoutDashboard,
  TableProperties,
  Layers,
  BarChart3,
  Globe,
  Zap,
  LineChart,
  TrendingUp,
  Search,
  Compass,
} from 'lucide-react';
import { searchTickers } from '@/lib/sdk';
import * as VisuallyHidden from '@radix-ui/react-visually-hidden';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import type { UniverseEntry } from '@dataplat/sdk';
import { formatLargeNumber } from '@dataplat/sdk';

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const PAGES = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'Screener', path: '/screener', icon: TableProperties },
  { label: 'Options', path: '/options', icon: Layers },
  { label: 'Compare', path: '/compare', icon: BarChart3 },
  { label: 'Macro', path: '/macro', icon: Globe },
  { label: 'Commodities', path: '/commodities', icon: LineChart },
  { label: 'Signals', path: '/signals', icon: Zap },
  { label: 'Rotation', path: '/rotation', icon: Compass },
];

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<UniverseEntry[]>([]);

  // Debounced ticker search
  useEffect(() => {
    if (query.length < 1) {
      setResults([]);
      return;
    }
    const timeout = setTimeout(() => {
      searchTickers(query, 8)
        .then(setResults)
        .catch(() => setResults([]));
    }, 150);
    return () => clearTimeout(timeout);
  }, [query]);

  const go = useCallback(
    (path: string) => {
      navigate(path);
      onOpenChange(false);
      setQuery('');
      setResults([]);
    },
    [navigate, onOpenChange],
  );

  // Reset on close
  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults([]);
    }
  }, [open]);

  return (
    <Command.Dialog
      open={open}
      onOpenChange={onOpenChange}
      label="Search"
      className="fixed inset-0 z-50 flex items-start justify-center pt-[20vh]"
      overlayClassName="fixed inset-0 bg-black/60 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-xl border border-border-default bg-surface-secondary shadow-none overflow-hidden">
        <VisuallyHidden.Root asChild>
          <DialogPrimitive.Title>Search</DialogPrimitive.Title>
        </VisuallyHidden.Root>
        <VisuallyHidden.Root asChild>
          <DialogPrimitive.Description>Search for tickers, companies, or pages</DialogPrimitive.Description>
        </VisuallyHidden.Root>
        <div className="flex items-center gap-2 border-b border-border-subtle px-4 py-3">
          <Search size={16} strokeWidth={1.8} className="text-text-muted shrink-0" />
          <Command.Input
            value={query}
            onValueChange={setQuery}
            placeholder="Search ticker, company, or page..."
            className="flex-1 bg-transparent border-none outline-none text-[14px] text-text-primary placeholder:text-text-muted font-sans"
          />
          <kbd className="font-mono text-[10px] text-text-muted bg-surface-tertiary px-1.5 py-0.5 rounded-sm">
            ESC
          </kbd>
        </div>

        <Command.List className="max-h-80 overflow-y-auto p-2">
          <Command.Empty className="px-4 py-8 text-center text-[13px] text-text-muted">
            No results found.
          </Command.Empty>

          {/* Ticker results */}
          {results.length > 0 && (
            <Command.Group
              heading="Tickers"
              className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.08em] [&_[cmdk-group-heading]]:text-text-muted"
            >
              {results.map((r) => (
                <Command.Item
                  key={`ticker-${r.ticker}`}
                  value={`${r.ticker} ${r.name}`}
                  onSelect={() => go(`/ticker/${r.ticker}`)}
                  className="flex items-center gap-3 px-2 py-2 rounded-md cursor-pointer text-text-secondary data-[selected=true]:bg-surface-hover data-[selected=true]:text-text-primary"
                >
                  <TrendingUp size={14} strokeWidth={1.8} className="text-text-muted shrink-0" />
                  <span className="font-mono text-[13px] font-bold text-text-primary min-w-[50px]">
                    {r.ticker}
                  </span>
                  <span className="text-[13px] text-text-muted truncate flex-1">
                    {r.name}
                  </span>
                  <span className="text-[11px] text-text-muted font-sans">Ticker</span>
                </Command.Item>
              ))}
            </Command.Group>
          )}

          {/* Options routes for ticker results */}
          {results.length > 0 && (
            <Command.Group
              heading="Options"
              className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.08em] [&_[cmdk-group-heading]]:text-text-muted"
            >
              {results.map((r) => (
                <Command.Item
                  key={`options-${r.ticker}`}
                  value={`${r.ticker} options ${r.name}`}
                  onSelect={() => go(`/options/${r.ticker}`)}
                  className="flex items-center gap-3 px-2 py-2 rounded-md cursor-pointer text-text-secondary data-[selected=true]:bg-surface-hover data-[selected=true]:text-text-primary"
                >
                  <Layers size={14} strokeWidth={1.8} className="text-text-muted shrink-0" />
                  <span className="font-mono text-[13px] font-bold text-text-primary min-w-[50px]">
                    {r.ticker}
                  </span>
                  <span className="text-[13px] text-text-muted truncate flex-1">
                    {r.name}
                  </span>
                  <span className="text-[11px] text-chart-8 font-sans">Options</span>
                </Command.Item>
              ))}
            </Command.Group>
          )}
          <Command.Group
            heading="Pages"
            className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.08em] [&_[cmdk-group-heading]]:text-text-muted"
          >
            {PAGES.map((page) => (
              <Command.Item
                key={page.path}
                value={page.label}
                onSelect={() => go(page.path)}
                className="flex items-center gap-3 px-2 py-2 rounded-md cursor-pointer text-text-secondary data-[selected=true]:bg-surface-hover data-[selected=true]:text-text-primary"
              >
                <page.icon size={14} strokeWidth={1.8} className="text-text-muted shrink-0" />
                <span className="text-[13px]">{page.label}</span>
              </Command.Item>
            ))}
          </Command.Group>
        </Command.List>
      </div>
    </Command.Dialog>
  );
}
