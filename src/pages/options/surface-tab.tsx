import { useState } from 'react';
import type { IVSurfacePoint, FlowSurfaceResult } from '@dataplat/sdk';
import { SurfaceHeatmap } from '@/components/charts/surface-heatmap';
import { Card } from '@/components/ui/card';
import { CHART_THEME } from '@/lib/chart-theme';

type Metric = 'iv' | 'delta' | 'volume' | 'oi' | 'volOi' | 'bias' | 'flow' | 'flowBias';
type PutCallFilter = 'call' | 'put' | 'both';

const METRIC_OPTIONS: { value: Metric; label: string; requiresFlow?: boolean }[] = [
  { value: 'iv', label: 'IV' },
  { value: 'delta', label: 'Delta' },
  { value: 'volume', label: 'Volume' },
  { value: 'oi', label: 'OI' },
  { value: 'volOi', label: 'Vol/OI' },
  { value: 'bias', label: 'Bias' },
  { value: 'flow', label: 'Flow ($)', requiresFlow: true },
  { value: 'flowBias', label: 'Flow Bias', requiresFlow: true },
];

const PUT_CALL_OPTIONS: { value: PutCallFilter; label: string }[] = [
  { value: 'call', label: 'Calls' },
  { value: 'put', label: 'Puts' },
  { value: 'both', label: 'Both' },
];

interface SurfaceTabProps {
  ivSurface: IVSurfacePoint[];
  flowSurface?: FlowSurfaceResult;
  currentPrice?: number;
}

export function SurfaceTab({ ivSurface, flowSurface, currentPrice }: SurfaceTabProps) {
  const [metric, setMetric] = useState<Metric>('iv');
  const hasFlowData = flowSurface?.points && flowSurface.points.length > 0;
  
  // DEBUG: Remove after fixing
  console.log('[SurfaceTab] flowSurface:', flowSurface);
  console.log('[SurfaceTab] hasFlowData:', hasFlowData);
  const [putCallFilter, setPutCallFilter] = useState<PutCallFilter>('both');

  return (
    <div className="overflow-hidden p-4">
      <Card>
        <div className="flex items-center justify-between mb-3">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
            Options Surface · Strike × Expiration
            <span className="ml-2 text-[10px] font-mono font-normal text-text-muted/70">
              {ivSurface.length} points
            </span>
          </div>
          <div className="flex items-center gap-3">
            {/* Metric toggle */}
            <div className="flex gap-0.5 rounded-md bg-surface-tertiary p-0.5">
              {METRIC_OPTIONS.map((opt) => {
                const isDisabled = opt.requiresFlow && !hasFlowData;
                return (
                  <button
                    key={opt.value}
                    onClick={() => !isDisabled && setMetric(opt.value)}
                    disabled={isDisabled}
                    title={isDisabled ? 'Flow data not available for this ticker' : undefined}
                    className={`px-2.5 py-1 rounded-sm border-none font-mono text-[11px] font-medium transition-all duration-[120ms] ${
                      isDisabled
                        ? 'cursor-not-allowed text-text-muted/40'
                        : metric === opt.value
                          ? 'bg-accent-glow text-accent font-semibold cursor-pointer'
                          : 'bg-transparent text-text-muted hover:text-text-secondary cursor-pointer'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            {/* Put/Call filter toggle */}
            <div className="flex gap-0.5 rounded-md bg-surface-tertiary p-0.5">
              {PUT_CALL_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setPutCallFilter(opt.value)}
                  className={`px-2.5 py-1 rounded-sm border-none font-mono text-[11px] font-medium cursor-pointer transition-all duration-[120ms] ${
                    putCallFilter === opt.value
                      ? 'bg-accent-glow text-accent font-semibold'
                      : 'bg-transparent text-text-muted hover:text-text-secondary'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {ivSurface.length === 0 ? (
          <div 
            className="flex flex-col items-center justify-center gap-2"
            style={{ height: 'calc(100vh - 240px)' }}
          >
            <span className="text-[13px] text-text-muted">No IV surface data available</span>
            <span className="text-[11px] text-text-muted">This data loads with the options analytics — try switching to Analytics tab first</span>
          </div>
        ) : (
          <div style={{ height: 'calc(100vh - 240px)' }}>
            <SurfaceHeatmap
              data={ivSurface}
              flowData={flowSurface}
              currentPrice={currentPrice}
              height={-1}
              metric={metric}
              putCallFilter={putCallFilter}
            />
          </div>
        )}

        {/* Footer legend */}
        <div className="flex items-center gap-4 pt-3 px-1">
          <span className="text-[10px] text-text-muted font-sans">
            Dashed line: ATM
          </span>
          <span className="text-[10px] text-text-muted font-sans">
            Hover for details
          </span>
          {currentPrice && (
            <span className="text-[10px] font-mono" style={{ color: CHART_THEME.surface.accent }}>
              ${currentPrice.toFixed(2)}
            </span>
          )}
        </div>
      </Card>
    </div>
  );
}
