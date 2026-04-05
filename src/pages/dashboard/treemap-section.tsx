import { useNavigate } from 'react-router-dom';
import type { TreemapTicker } from '@dataplat/sdk';
import { Card, CardTitle } from '@/components/ui/card';
import { TreemapHeatmap } from '@/components/charts/treemap-heatmap';

interface TreemapSectionProps {
  data: TreemapTicker[];
}

export function TreemapSection({ data }: TreemapSectionProps) {
  const navigate = useNavigate();

  return (
    <Card>
      <CardTitle>MARKET MAP · S&P 500 · DAILY CHANGE</CardTitle>
      <TreemapHeatmap
        data={data}
        height={420}
        onTickerClick={(t) => navigate(`/ticker/${t}`)}
      />
      <div className="flex items-center justify-center gap-2 mt-2.5">
        <span className="font-mono text-[10px] text-text-muted">−5%</span>
        <div
          className="w-48 h-1.5 rounded-sm"
          style={{
            background: 'linear-gradient(90deg, #dc2626, #ef4444, #f87171, #374151, #34d399, #10b981, #059669)',
          }}
        />
        <span className="font-mono text-[10px] text-text-muted">+5%</span>
      </div>
    </Card>
  );
}
