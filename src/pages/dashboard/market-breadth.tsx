import { useNavigate } from 'react-router-dom';
import type { MarketBreadth, HighLowCounts } from '@/hooks/use-dashboard-data';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface MarketBreadthProps {
  breadth: MarketBreadth | null;
  highLowCounts: HighLowCounts | null;
}

export function MarketBreadth({ breadth, highLowCounts }: MarketBreadthProps) {
  const navigate = useNavigate();

  if (!breadth) return null;

  const advPct = breadth.total > 0 ? (breadth.advancers / breadth.total) * 100 : 50;

  return (
    <div className="grid grid-cols-[1fr_auto] gap-3">
      {/* Breadth bar */}
      <Card className="flex flex-col gap-2 p-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted">
            MARKET BREADTH
          </span>
          <span className="font-mono text-[12px] text-text-muted">
            {breadth.total} tickers
          </span>
        </div>

        {/* Stacked bar */}
        <div className="flex h-5 w-full rounded-md overflow-hidden">
          <div
            className="flex items-center justify-center text-[10px] font-mono font-semibold text-white transition-all duration-300"
            style={{ width: `${advPct}%`, background: '#10b981' }}
          >
            {breadth.advancers}
          </div>
          <div
            className="flex items-center justify-center text-[10px] font-mono font-semibold text-white transition-all duration-300"
            style={{ width: `${100 - advPct}%`, background: '#ef4444' }}
          >
            {breadth.decliners}
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px]">
          <span className="text-positive font-mono font-semibold">
            ▲ {breadth.advancers} advancing
          </span>
          <span className="text-text-muted font-mono">
            avg {breadth.avgChange >= 0 ? '+' : ''}{breadth.avgChange}%
          </span>
          <span className="text-negative font-mono font-semibold">
            ▼ {breadth.decliners} declining
          </span>
        </div>
      </Card>

      {/* 52-week hi/lo counts */}
      {highLowCounts && (
        <Card
          role="button"
          tabIndex={0}
          className="flex flex-col items-center justify-center gap-1 p-3 min-w-[140px] cursor-pointer hover:border-border-default transition-colors duration-[120ms]"
          onClick={() => navigate('/signals')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              navigate('/signals');
            }
          }}
          aria-label="View 52-week highs and lows signals"
        >
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted">
            52W HI / LO
          </span>
          <div className="flex items-baseline gap-3">
            <span className="font-mono text-[22px] font-bold text-positive">
              {highLowCounts.newHighs}
            </span>
            <span className="text-text-muted text-[14px]">/</span>
            <span className="font-mono text-[22px] font-bold text-negative">
              {highLowCounts.newLows}
            </span>
          </div>
          <span className="text-[10px] text-text-muted">
            tap for details →
          </span>
        </Card>
      )}
    </div>
  );
}
