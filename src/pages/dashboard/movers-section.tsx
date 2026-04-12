import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Mover } from '@dataplat/sdk';
import { Card, CardTitle } from '@/components/ui/card';
import { MoverRow } from '@/components/data/mover-row';
import { Section } from '@/components/layout/section';
import { useKeyboardNavigation } from '@/hooks/use-keyboard-navigation';
import { cn } from '@/lib/utils';

interface MoversSectionProps {
  gainers: Mover[];
  losers: Mover[];
  active: Mover[];
}

interface MoversCardProps {
  title: string;
  titleClass: string;
  borderClass: string;
  movers: Mover[];
  showVolume?: boolean;
}

function MoversCard({ title, titleClass, borderClass, movers, showVolume }: MoversCardProps) {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);

  const { selectedIndex, onKeyDown } = useKeyboardNavigation({
    items: movers,
    onSelect: (m) => navigate(`/ticker/${m.ticker}`),
    containerRef,
  });

  return (
    <Card className={cn('border-t-2', borderClass)}>
      <CardTitle className={titleClass}>{title}</CardTitle>
      {/* tabIndex makes the list focusable; outline-none removes the default focus ring */}
      <div
        ref={containerRef}
        tabIndex={0}
        onKeyDown={onKeyDown}
        className="outline-none focus:ring-1 focus:ring-accent/30 rounded-md"
      >
        {movers.map((m, i) => (
          <MoverRow
            key={`${m.ticker}-${i}`}
            rank={i + 1}
            ticker={m.ticker}
            name={m.name}
            price={m.close}
            changePct={showVolume ? undefined : m.changePct}
            volume={showVolume ? m.volume : undefined}
            selected={i === selectedIndex}
            onClick={() => navigate(`/ticker/${m.ticker}`)}
          />
        ))}
      </div>
    </Card>
  );
}

export function MoversSection({ gainers, losers, active }: MoversSectionProps) {
  return (
    <Section columns="auto">
      <MoversCard
        title="TOP GAINERS"
        titleClass="text-positive"
        borderClass="border-t-positive"
        movers={gainers}
      />
      <MoversCard
        title="TOP LOSERS"
        titleClass="text-negative"
        borderClass="border-t-negative"
        movers={losers}
      />
      <MoversCard
        title="MOST ACTIVE"
        titleClass="text-accent"
        borderClass="border-t-accent"
        movers={active}
        showVolume
      />
    </Section>
  );
}
