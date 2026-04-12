import { useNavigate } from 'react-router-dom';
import type { LatestPrice, MiniBar, TreasuryYield, IVGauge } from '@dataplat/sdk';
import { formatCurrency, formatPercent } from '@dataplat/sdk';
import { ChangeBadge } from '@/components/data/change-badge';
import { Sparkline } from '@/components/charts/sparkline';

interface MarketPulseProps {
  indexPrices: LatestPrice[];
  indexSparklines: Record<string, MiniBar[]>;
  latestYield: TreasuryYield | null;
  ivGauge: IVGauge | null;
}

export function MarketPulse({ indexPrices, indexSparklines, latestYield, ivGauge }: MarketPulseProps) {
  const navigate = useNavigate();

  const yieldSpread = latestYield?.yield10Year != null && latestYield?.yield2Year != null
    ? latestYield.yield10Year - latestYield.yield2Year : null;

  return (
    <div className="flex items-center justify-between flex-wrap rounded-xl border border-border-subtle bg-surface-secondary px-4 py-2.5 gap-2">
      <div className="flex items-center gap-1.5 flex-wrap">
        {indexPrices.map((idx) => (
          <button
            key={idx.ticker}
            onClick={() => navigate(`/ticker/${idx.ticker}`)}
            className="flex items-center gap-2 rounded-lg px-2.5 py-1 bg-transparent border-none cursor-pointer transition-colors duration-[120ms] hover:bg-surface-tertiary"
          >
            <span className="font-mono text-[12px] font-bold text-text-primary tracking-[0.03em]">
              {idx.ticker}
            </span>
            <span className="font-mono text-[15px] font-semibold text-text-primary">
              {formatCurrency(idx.close)}
            </span>
            <ChangeBadge value={idx.changePct} />
            <Sparkline data={indexSparklines[idx.ticker] ?? []} width={48} height={18} />
          </button>
        ))}
      </div>

      <div className="flex items-center gap-4 pl-4 border-l border-border-subtle">
        {yieldSpread != null && (
          <div className="flex items-baseline gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
              2s10s
            </span>
            <span className={`font-mono text-[14px] font-semibold ${yieldSpread >= 0 ? 'text-positive' : 'text-negative'}`}>
              {yieldSpread >= 0 ? '+' : ''}{yieldSpread.toFixed(2)}%
            </span>
          </div>
        )}
        {ivGauge && (
          <div className="flex items-baseline gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
              IV Rank
            </span>
            <span className="font-mono text-[14px] font-semibold text-chart-8">
              {ivGauge.percentileRank.toFixed(0)}th
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
