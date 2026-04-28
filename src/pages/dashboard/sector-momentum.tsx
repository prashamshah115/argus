import type { SectorPerformance, MomentumBar } from '@dataplat/sdk';
import { Section } from '@/components/layout/section';
import { Card, CardTitle } from '@/components/ui/card';
import { SectorTag } from '@/components/data/sector-tag';
import { MomentumChart } from '@/components/charts/momentum-chart';

interface SectorMomentumProps {
  sectors: SectorPerformance[];
  momentum: MomentumBar[];
}

export function SectorMomentum({ sectors, momentum }: SectorMomentumProps) {
  return (
    <Section columns={2}>
      <Card>
        <CardTitle>SECTOR PERFORMANCE · 1W</CardTitle>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-1.5">
          {sectors.map((s) => (
            <SectorTag
              key={s.sector}
              sector={s.sector}
              returnPct={s.avgReturnPct}
              tickerCount={s.tickerCount}
            />
          ))}
        </div>
      </Card>

      <Card>
        <CardTitle>MOMENTUM VELOCITY · SPY · WEEKLY</CardTitle>
        <MomentumChart data={momentum} height={180} />
      </Card>
    </Section>
  );
}
