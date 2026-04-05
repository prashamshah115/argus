import { useNavigate } from 'react-router-dom';
import type { Mover } from '@dataplat/sdk';
import { Card, CardTitle } from '@/components/ui/card';
import { MoverRow } from '@/components/data/mover-row';
import { Section } from '@/components/layout/section';

interface MoversSectionProps {
  gainers: Mover[];
  losers: Mover[];
  active: Mover[];
}

export function MoversSection({ gainers, losers, active }: MoversSectionProps) {
  const navigate = useNavigate();

  return (
    <Section columns="auto">
      <Card className="border-t-2 border-t-positive">
        <CardTitle className="text-positive">TOP GAINERS</CardTitle>
        {gainers.map((m, i) => (
          <MoverRow
            key={`${m.ticker}-${i}`}
            rank={i + 1}
            ticker={m.ticker}
            name={m.name}
            price={m.close}
            changePct={m.changePct}
            onClick={() => navigate(`/ticker/${m.ticker}`)}
          />
        ))}
      </Card>

      <Card className="border-t-2 border-t-negative">
        <CardTitle className="text-negative">TOP LOSERS</CardTitle>
        {losers.map((m, i) => (
          <MoverRow
            key={`${m.ticker}-${i}`}
            rank={i + 1}
            ticker={m.ticker}
            name={m.name}
            price={m.close}
            changePct={m.changePct}
            onClick={() => navigate(`/ticker/${m.ticker}`)}
          />
        ))}
      </Card>

      <Card className="border-t-2 border-t-accent">
        <CardTitle className="text-accent">MOST ACTIVE</CardTitle>
        {active.map((m, i) => (
          <MoverRow
            key={`${m.ticker}-${i}`}
            rank={i + 1}
            ticker={m.ticker}
            name={m.name}
            price={m.close}
            volume={m.volume}
            onClick={() => navigate(`/ticker/${m.ticker}`)}
          />
        ))}
      </Card>
    </Section>
  );
}
