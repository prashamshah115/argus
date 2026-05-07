import { useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  TableProperties,
  Layers,
  BarChart3,
  Globe,
  Zap,
  LineChart,
  Search,
  Compass,
  MessageSquare,
  Settings as SettingsIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from '@/components/ui/tooltip';
import { UserMenu } from './user-menu';

const ICON_MAP = {
  LayoutDashboard,
  TableProperties,
  Layers,
  BarChart3,
  Globe,
  Zap,
  LineChart,
  Compass,
  MessageSquare,
} as const;

interface NavItem {
  path: string;
  label: string;
  icon: keyof typeof ICON_MAP;
  shortcut?: string;
  dynamic?: boolean;
}

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Markets',
    items: [
      { path: '/', label: 'Dashboard', icon: 'LayoutDashboard', shortcut: '⌘1' },
      { path: '/screener', label: 'Screener', icon: 'TableProperties', shortcut: '⌘2' },
    ],
  },
  {
    label: 'Analysis',
    items: [
      { path: '/options/SPY', label: 'Options', icon: 'Layers', shortcut: '⌘3', dynamic: true },
      { path: '/compare', label: 'Compare', icon: 'BarChart3', shortcut: '⌘4' },
    ],
  },
  {
    label: 'Macro',
    items: [
      { path: '/macro', label: 'Macro', icon: 'Globe', shortcut: '⌘5' },
      { path: '/commodities', label: 'Commodities', icon: 'LineChart', shortcut: '⌘6' },
      { path: '/signals', label: 'Signals', icon: 'Zap', shortcut: '⌘7' },
      { path: '/rotation', label: 'Rotation', icon: 'Compass', shortcut: '⌘8' },
    ],
  },
  {
    label: 'Assistant',
    items: [
      { path: '/chat', label: 'Chat', icon: 'MessageSquare', shortcut: '⌘0' },
    ],
  },
];

interface SidebarProps {
  onCommandOpen?: () => void;
  onOpenSettings?: () => void;
}

export function Sidebar({ onCommandOpen, onOpenSettings }: SidebarProps) {
  const navigate = useNavigate();
  const location = useLocation();

  function isActive(path: string): boolean {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path.split('/').slice(0, 2).join('/'));
  }

  return (
    <TooltipProvider delayDuration={300}>
      <nav className="flex h-full w-14 flex-col items-center bg-surface-secondary border-r border-border-subtle pt-12 pb-3 gap-1">
        {/* Logo */}
        <div className="mb-3 flex h-7 w-7 items-center justify-center rounded-md bg-accent-glow font-display text-[14px] font-semibold text-accent">
          A
        </div>

        {/* Command palette trigger */}
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={onCommandOpen}
              aria-label="Open command palette"
              className="flex h-9 w-9 items-center justify-center rounded-md text-text-muted hover:bg-surface-hover hover:text-text-secondary transition-colors duration-[120ms] cursor-pointer"
            >
              <Search size={18} strokeWidth={1.8} />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">
            <span>Search</span>
            <span className="ml-2 text-text-muted">⌘K</span>
          </TooltipContent>
        </Tooltip>

        <Separator className="my-1 w-6" />

        {/* Nav groups */}
        {NAV_GROUPS.map((group, gi) => (
          <div key={group.label} className="flex flex-col items-center gap-1">
            {gi > 0 && <Separator className="my-1 w-6" />}
            {group.items.map((item) => {
              const Icon = ICON_MAP[item.icon];
              // For dynamic items (Options), use the current underlying if on that page
              const resolvedPath = item.dynamic && location.pathname.startsWith('/options')
                ? location.pathname
                : item.path;
              const active = isActive(item.dynamic ? '/options' : item.path);

              return (
                <Tooltip key={item.path}>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => navigate(resolvedPath)}
                      aria-label={item.label}
                      className={cn(
                        'flex h-9 w-9 items-center justify-center rounded-md transition-colors duration-[120ms] cursor-pointer',
                        active
                          ? 'bg-chart-8/8 text-chart-8 border-l-[3px] border-chart-8'
                          : 'text-text-muted hover:bg-surface-hover hover:text-text-secondary border-l-[3px] border-transparent',
                      )}
                    >
                      <Icon size={18} strokeWidth={1.8} />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="right">
                    <span>{item.label}</span>
                    {item.shortcut && (
                      <span className="ml-2 text-text-muted">{item.shortcut}</span>
                    )}
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </div>
        ))}

        {/* Settings + account pinned to the bottom */}
        <div className="flex-1" />
        {onOpenSettings && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={onOpenSettings}
                aria-label="Settings"
                className="flex h-9 w-9 items-center justify-center rounded-md text-text-muted hover:bg-surface-hover hover:text-text-secondary transition-colors duration-[120ms] cursor-pointer"
              >
                <SettingsIcon size={18} strokeWidth={1.8} />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">
              <span>Settings</span>
              <span className="ml-2 text-text-muted">⌘,</span>
            </TooltipContent>
          </Tooltip>
        )}
        <UserMenu />
      </nav>
    </TooltipProvider>
  );
}
