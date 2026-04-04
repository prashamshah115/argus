import { useNavigate, useLocation } from 'react-router-dom';

interface NavItem {
  path: string;
  label: string;
  /** SVG path data for stroke-only icon (24x24 viewbox) */
  icon: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    path: '/',
    label: 'Dashboard',
    icon: 'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M9 22V12h6v10',
  },
  {
    path: '/screener',
    label: 'Screener',
    icon: 'M3 6h18 M3 12h18 M3 18h18 M8 6v12 M16 6v12',
  },
  {
    path: '/options/SPY',
    label: 'Options',
    icon: 'M12 2L2 7l10 5 10-5-10-5z M2 17l10 5 10-5 M2 12l10 5 10-5',
  },
  {
    path: '/macro',
    label: 'Macro',
    icon: 'M2 20h20 M5 20V10 M9 20V4 M13 20V14 M17 20V8 M21 20V2',
  },
  {
    path: '/compare',
    label: 'Compare',
    icon: 'M18 20V10 M12 20V4 M6 20V14',
  },
];

export function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <nav style={{
      width: 56,
      height: '100%',
      background: 'var(--bg-secondary)',
      borderRight: '1px solid var(--border-subtle)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      paddingTop: 48,
      gap: 4,
    }}>
      {/* Logo mark — below macOS traffic lights */}
      <div style={{
        width: 28,
        height: 28,
        borderRadius: 'var(--radius-md)',
        background: 'var(--accent-glow)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
        color: 'var(--accent)',
        fontFamily: 'var(--font-display)',
        fontWeight: 600,
        fontSize: 14,
      }}>
        A
      </div>

      {NAV_ITEMS.map((item) => {
        const isActive = location.pathname === item.path
          || (item.path !== '/' && location.pathname.startsWith(item.path.split('/').slice(0, 2).join('/')));

        return (
          <button
            key={item.path}
            onClick={() => navigate(item.path)}
            title={item.label}
            style={{
              width: 36,
              height: 36,
              borderRadius: 'var(--radius-md)',
              border: 'none',
              background: isActive ? 'var(--accent-glow)' : 'transparent',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background 0.12s ease',
            }}
            onMouseEnter={(e) => {
              if (!isActive) e.currentTarget.style.background = 'var(--bg-hover)';
            }}
            onMouseLeave={(e) => {
              if (!isActive) e.currentTarget.style.background = 'transparent';
            }}
          >
            <svg
              width={18}
              height={18}
              viewBox="0 0 24 24"
              fill="none"
              stroke={isActive ? 'var(--accent)' : 'var(--text-muted)'}
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={item.icon} />
            </svg>
          </button>
        );
      })}
    </nav>
  );
}
