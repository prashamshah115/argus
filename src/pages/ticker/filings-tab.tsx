import { useState, useMemo } from 'react';
import { ChevronDown } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useFilingsData } from '@/hooks/use-filings-data';
import { formatLargeNumber } from '@dataplat/sdk';
import type { SecFiling, InsiderTrade, InstitutionalHolder, MaterialEvent } from '@/lib/sdk';
import { cn } from '@/lib/utils';

interface FilingsTabProps {
  ticker: string | undefined;
}

// ── Enriched filing row ───────────────────────────────────────────

interface EnrichedFiling {
  formType: string;
  description: string;
  date: string;
  url: string;
  /** Optional right-side value (e.g., "$5.2M" for insider trades) */
  value?: string;
  valueColor?: string;
}

// ── Enrich raw filings with data from other tables ────────────────

function enrichFilings(
  filings: SecFiling[],
  insiderTrades: InsiderTrade[],
  events: MaterialEvent[],
  holders: InstitutionalHolder[],
): EnrichedFiling[] {
  // Build lookup maps by date for cross-referencing
  // Form 4 → match insider trades by filed date
  const insiderByDate = new Map<string, InsiderTrade[]>();
  for (const t of insiderTrades) {
    const key = t.filedDate;
    const arr = insiderByDate.get(key) ?? [];
    arr.push(t);
    insiderByDate.set(key, arr);
  }
  // Track which insider trades we've used
  const usedInsiders = new Map<string, number>(); // date → index consumed

  // 8-K → match material events by filed date
  const eventsByDate = new Map<string, MaterialEvent[]>();
  for (const e of events) {
    const key = e.filedDate;
    const arr = eventsByDate.get(key) ?? [];
    arr.push(e);
    eventsByDate.set(key, arr);
  }
  const usedEvents = new Map<string, number>();

  return filings.map((f) => {
    // Form 4 / 3 / 5 → use insider trade name
    if (['4', '3', '5', '4/A'].includes(f.formType)) {
      const trades = insiderByDate.get(f.filedDate);
      if (trades && trades.length > 0) {
        const idx = usedInsiders.get(f.filedDate) ?? 0;
        const t = trades[idx % trades.length];
        usedInsiders.set(f.filedDate, idx + 1);
        if (t) {
          const typeLabel = t.type === 'buy' ? 'Buy' : 'Sell';
          return {
            formType: f.formType,
            description: `${t.name.split(' ').slice(0, 2).join(' ')} — ${typeLabel}${t.title ? ` · ${t.title.slice(0, 20)}` : ''}`,
            date: f.filedDate,
            url: f.filingUrl,
            value: t.value != null ? `$${formatLargeNumber(t.value)}` : undefined,
            valueColor: t.type === 'buy' ? 'var(--green)' : 'var(--red)',
          };
        }
      }
    }

    // 8-K → use material event description
    if (['8-K', '8-K/A'].includes(f.formType)) {
      const evts = eventsByDate.get(f.filedDate);
      if (evts && evts.length > 0) {
        const idx = usedEvents.get(f.filedDate) ?? 0;
        const e = evts[idx % evts.length];
        usedEvents.set(f.filedDate, idx + 1);
        if (e) {
          return {
            formType: f.formType,
            description: e.itemDescription,
            date: f.filedDate,
            url: f.filingUrl,
          };
        }
      }
    }

    // SC 13G/D → use holder name
    if (['SC 13G', 'SC 13G/A', 'SC 13D', 'SC 13D/A', 'SCHEDULE 13G', 'SCHEDULE 13G/A', 'SCHEDULE 13D', 'SCHEDULE 13D/A'].includes(f.formType)) {
      // Find a holder whose filing date matches
      const h = holders.find((hh) => hh.filedDate === f.filedDate);
      if (h) {
        return {
          formType: f.formType,
          description: h.name.slice(0, 40),
          date: f.filedDate,
          url: f.filingUrl,
          value: h.classPct != null ? `${h.classPct.toFixed(1)}%` : undefined,
          valueColor: 'var(--chart-7)',
        };
      }
    }

    // Default: smart description
    return {
      formType: f.formType,
      description: smartDesc(f),
      date: f.filedDate,
      url: f.filingUrl,
    };
  });
}

// ── Smart descriptions ────────────────────────────────────────────

const FORM_DESC: Record<string, string> = {
  '10-K': 'Annual Report', '10-K/A': 'Annual Report (Amended)',
  '10-Q': 'Quarterly Report', '10-Q/A': 'Quarterly Report (Amended)',
  '20-F': 'Foreign Annual Report', '20-F/A': 'Foreign Annual (Amended)',
  'NT 10-K': 'Late Annual Filing Notice', 'NT 10-Q': 'Late Quarterly Filing Notice',
  '8-K': 'Current Report', '8-K/A': 'Current Report (Amended)',
  '4': 'Insider Transaction', '3': 'Initial Insider Filing', '5': 'Annual Insider Statement', '4/A': 'Insider Transaction (Amended)',
  'S-1': 'IPO Registration', 'S-1/A': 'IPO Registration (Amended)',
  'S-3': 'Shelf Registration', 'S-3/A': 'Shelf Registration (Amended)', 'S-3ASR': 'Auto Shelf Registration',
  'S-4': 'Merger Registration', 'S-4/A': 'Merger Registration (Amended)',
  'S-8': 'Employee Stock Plan', 'S-8 POS': 'Employee Stock Plan (Post-Eff.)',
  'F-1': 'Foreign IPO Registration', 'F-3': 'Foreign Shelf Registration',
  '144': 'Restricted Stock Sale Notice',
  'SC 13G': 'Passive Ownership >5%', 'SC 13G/A': 'Passive Ownership (Amended)',
  'SC 13D': 'Active Ownership >5%', 'SC 13D/A': 'Active Ownership (Amended)',
  'SCHEDULE 13G': 'Passive Ownership >5%', 'SCHEDULE 13G/A': 'Passive Ownership (Amended)',
  'SCHEDULE 13D': 'Active Ownership >5%', 'SCHEDULE 13D/A': 'Active Ownership (Amended)',
  'CORRESP': 'SEC Correspondence', 'EFFECT': 'Registration Effective',
  '424B3': 'Prospectus', '424B5': 'Prospectus Supplement',
  'DEFA14A': 'Proxy Supplement', 'DEF 14A': 'Proxy Statement', 'PRE 14A': 'Preliminary Proxy',
  '425': 'Merger/Acquisition Communication',
};

function smartDesc(f: SecFiling): string {
  if (f.primaryDocDesc
    && f.primaryDocDesc !== f.formType
    && !f.primaryDocDesc.toUpperCase().startsWith('FORM ')
    && f.primaryDocDesc.toUpperCase() !== f.formType.toUpperCase()
    && f.primaryDocDesc.length > 3) {
    return f.primaryDocDesc;
  }
  return FORM_DESC[f.formType] ?? f.formType;
}

// ── Category definitions ──────────────────────────────────────────

interface Category {
  id: string;
  label: string;
  color: string;
  filter: (f: SecFiling) => boolean;
}

const SECTION_CATEGORIES: Category[] = [
  { id: 'financial', label: 'Financials', color: 'var(--chart-1)', filter: (f) => ['10-K', '10-K/A', '10-Q', '10-Q/A', '20-F', '20-F/A', 'NT 10-K', 'NT 10-Q'].includes(f.formType) },
  { id: 'disclosure', label: 'Disclosures', color: 'var(--chart-6)', filter: (f) => ['8-K', '8-K/A'].includes(f.formType) },
  { id: 'insider', label: 'Insider', color: 'var(--chart-3)', filter: (f) => ['4', '3', '5', '4/A'].includes(f.formType) },
  { id: 'institutional', label: 'Institutional', color: 'var(--chart-7)', filter: (f) => ['SC 13G', 'SC 13G/A', 'SC 13D', 'SC 13D/A', 'SCHEDULE 13G', 'SCHEDULE 13G/A', 'SCHEDULE 13D', 'SCHEDULE 13D/A'].includes(f.formType) },
  { id: 'registration', label: 'Registration', color: 'var(--chart-5)', filter: (f) => ['S-1', 'S-1/A', 'S-3', 'S-3/A', 'S-3ASR', 'S-4', 'S-4/A', 'S-8', 'S-8 POS', 'F-1', 'F-3', '424B3', '424B5'].includes(f.formType) },
  { id: 'proxy', label: 'Proxy & Governance', color: 'var(--chart-8)', filter: (f) => ['DEF 14A', 'DEFA14A', 'PRE 14A'].includes(f.formType) },
  { id: 'other', label: 'Other', color: 'var(--text-muted)', filter: () => true }, // catch-all
];

function categorizeFilings(filings: SecFiling[]): Map<string, SecFiling[]> {
  const result = new Map<string, SecFiling[]>();
  const claimed = new Set<number>();

  for (const cat of SECTION_CATEGORIES) {
    if (cat.id === 'other') continue;
    const matched = filings.filter((f, i) => {
      if (claimed.has(i)) return false;
      return cat.filter(f);
    });
    matched.forEach((_, idx) => {
      const realIdx = filings.indexOf(matched[idx]!);
      claimed.add(realIdx);
    });
    if (matched.length > 0) result.set(cat.id, matched);
  }

  // Other = unclaimed
  const other = filings.filter((_, i) => !claimed.has(i));
  if (other.length > 0) result.set('other', other);

  return result;
}

// ── Component ─────────────────────────────────────────────────────

const DEFAULT_VISIBLE = 7;

export function FilingsTab({ ticker }: FilingsTabProps) {
  const { data, isLoading } = useFilingsData(ticker);

  const { enriched, categorized } = useMemo(() => {
    if (!data) return { enriched: [], categorized: new Map<string, SecFiling[]>() };
    const e = enrichFilings(data.filings, data.insiderTrades, data.events, data.holders);
    const c = categorizeFilings(data.filings);
    return { enriched: e, categorized: c };
  }, [data]);

  // Build enriched rows per category
  const enrichedByCategory = useMemo(() => {
    if (!data) return new Map<string, EnrichedFiling[]>();
    const result = new Map<string, EnrichedFiling[]>();
    for (const [catId, catFilings] of categorized) {
      const catEnriched = catFilings.map((f) => {
        // Find matching enriched row by url + date
        return enriched.find((e) => e.url === f.filingUrl && e.date === f.filedDate)
          ?? { formType: f.formType, description: smartDesc(f), date: f.filedDate, url: f.filingUrl };
      });
      result.set(catId, catEnriched);
    }
    return result;
  }, [data, enriched, categorized]);

  if (isLoading || !data) {
    return (
      <div className="h-full overflow-y-auto p-4">
        <div className="grid grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i}>
              <Skeleton className="h-5 w-32 mb-2" />
              <Skeleton className="h-48" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Also build a "Chronological" section from all enriched filings
  const chronologicalRows = enriched;

  // Determine which sections to show (non-empty only)
  const sections = SECTION_CATEGORIES
    .filter((cat) => enrichedByCategory.has(cat.id))
    .map((cat) => ({
      ...cat,
      rows: enrichedByCategory.get(cat.id)!,
    }));

  // Compute summary stats for section subtitles
  const sectionSubtitle = (catId: string, rows: EnrichedFiling[]): string | undefined => {
    if (rows.length === 0) return undefined;
    const latest = rows[0];
    if (!latest) return undefined;

    if (catId === 'financial') {
      const annuals = rows.filter((r) => ['10-K', '10-K/A', '20-F', '20-F/A'].includes(r.formType)).length;
      const quarters = rows.filter((r) => ['10-Q', '10-Q/A'].includes(r.formType)).length;
      const parts: string[] = [];
      if (annuals > 0) parts.push(`${annuals} annual`);
      if (quarters > 0) parts.push(`${quarters} quarterly`);
      return parts.join(', ') + ` · last filed ${formatDateCompact(latest.date)}`;
    }
    if (catId === 'disclosure') {
      return `last: ${latest.description.slice(0, 40)} · ${formatDateCompact(latest.date)}`;
    }
    if (catId === 'insider') {
      const buys = rows.filter((r) => r.description.toLowerCase().includes('buy')).length;
      const sells = rows.filter((r) => r.description.toLowerCase().includes('sell')).length;
      const parts: string[] = [];
      if (buys > 0) parts.push(`${buys} buys`);
      if (sells > 0) parts.push(`${sells} sells`);
      const signal = buys > sells ? 'net buying' : sells > buys ? 'net selling' : 'balanced';
      return `${signal} · ${parts.join(', ')}`;
    }
    if (catId === 'institutional') {
      return `${rows.length} holders on record`;
    }
    if (catId === 'registration') {
      const types = [...new Set(rows.map((r) => r.formType))];
      return types.slice(0, 4).join(', ') + ` · last ${formatDateCompact(latest.date)}`;
    }
    if (catId === 'proxy') {
      return `last filed ${formatDateCompact(latest.date)}`;
    }
    return undefined;
  };

  const chronoSubtitle = `${chronologicalRows.length} filings · last 2 years`;

  return (
    <div className="h-full overflow-y-auto px-5 py-4">
      <div className="grid grid-cols-2 gap-x-5 gap-y-5">
        {/* Chronological — always first, left column */}
        <FilingSection
          label="Chronological"
          color="var(--text-primary)"
          rows={chronologicalRows}
          subtitle={chronoSubtitle}
        />

        {/* Category sections */}
        {sections.map((sec) => (
          <FilingSection
            key={sec.id}
            label={sec.label}
            color={sec.color}
            rows={sec.rows}
            subtitle={sectionSubtitle(sec.id, sec.rows)}
          />
        ))}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Filing Section Card
// ═══════════════════════════════════════════════════════════════

function FilingSection({
  label,
  color,
  rows,
  subtitle,
}: {
  label: string;
  color: string;
  rows: EnrichedFiling[];
  subtitle?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const visibleRows = expanded ? rows : rows.slice(0, DEFAULT_VISIBLE);
  const hasMore = rows.length > DEFAULT_VISIBLE;

  return (
    <div>
      {/* Header */}
      <div className="flex items-baseline gap-2 mb-2">
        <h3 className="text-[13px] font-semibold" style={{ color }}>{label}</h3>
        <span className="font-mono text-[10px] text-text-muted">{rows.length}</span>
        {subtitle && (
          <span className="text-[10px] text-text-muted ml-1">· {subtitle}</span>
        )}
      </div>

      {/* Filing rows */}
      <div className="bg-surface-secondary rounded-lg border border-border-subtle overflow-hidden">
        {visibleRows.map((row, i) => (
          <a
            key={i}
            href={row.url}
            target="_blank"
            rel="noreferrer"
            className={cn(
              'flex items-center gap-3 px-3 py-2 hover:bg-surface-hover transition-colors duration-[60ms] no-underline',
              i < visibleRows.length - 1 && 'border-b border-border-subtle',
            )}
          >
            <span className={cn(
              'font-mono text-[9px] font-bold px-1.5 py-0.5 rounded-sm min-w-[48px] text-center shrink-0',
              formColor(row.formType),
            )}>
              {row.formType}
            </span>
            <span className="text-[11px] text-text-secondary truncate flex-1">
              {row.description}
            </span>
            {row.value && (
              <span
                className="font-mono text-[11px] font-semibold shrink-0"
                style={{ color: row.valueColor }}
              >
                {row.value}
              </span>
            )}
            <span className="font-mono text-[10px] text-text-muted shrink-0 w-[52px] text-right">
              {formatDateCompact(row.date)}
            </span>
          </a>
        ))}

        {/* Expand / Collapse */}
        {hasMore && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="w-full flex items-center justify-center gap-1 py-1.5 text-[10px] text-text-muted hover:text-text-secondary transition-colors bg-transparent border-none cursor-pointer border-t border-border-subtle"
          >
            <ChevronDown size={12} strokeWidth={1.8} className={cn('transition-transform', expanded && 'rotate-180')} />
            {expanded ? 'Show less' : `${rows.length - DEFAULT_VISIBLE} more`}
          </button>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════

function formatDateCompact(date: string): string {
  // "2026-03-27" → "03/27/26"
  if (date.length < 10) return date;
  return `${date.slice(5, 7)}/${date.slice(8, 10)}/${date.slice(2, 4)}`;
}

function formColor(type: string): string {
  const colors: Record<string, string> = {
    '10-K': 'text-chart-1 bg-chart-1/10', '10-K/A': 'text-chart-1 bg-chart-1/10',
    '10-Q': 'text-chart-2 bg-chart-2/10', '10-Q/A': 'text-chart-2 bg-chart-2/10',
    'NT 10-K': 'text-chart-1 bg-chart-1/10', 'NT 10-Q': 'text-chart-2 bg-chart-2/10',
    '20-F': 'text-chart-1 bg-chart-1/10', '20-F/A': 'text-chart-1 bg-chart-1/10',
    '8-K': 'text-chart-6 bg-chart-6/10', '8-K/A': 'text-chart-6 bg-chart-6/10',
    '4': 'text-chart-3 bg-chart-3/10', '3': 'text-chart-3 bg-chart-3/10', '5': 'text-chart-3 bg-chart-3/10', '4/A': 'text-chart-3 bg-chart-3/10',
    'S-1': 'text-chart-5 bg-chart-5/10', 'S-1/A': 'text-chart-5 bg-chart-5/10',
    'S-3': 'text-chart-5 bg-chart-5/10', 'S-3/A': 'text-chart-5 bg-chart-5/10', 'S-3ASR': 'text-chart-5 bg-chart-5/10',
    'S-4': 'text-chart-5 bg-chart-5/10', 'S-4/A': 'text-chart-5 bg-chart-5/10',
    'S-8': 'text-chart-4 bg-chart-4/10', 'S-8 POS': 'text-chart-4 bg-chart-4/10',
    'F-1': 'text-chart-5 bg-chart-5/10', 'F-3': 'text-chart-5 bg-chart-5/10',
    '144': 'text-text-muted bg-surface-tertiary',
    'SC 13G': 'text-chart-7 bg-chart-7/10', 'SC 13G/A': 'text-chart-7 bg-chart-7/10',
    'SC 13D': 'text-chart-7 bg-chart-7/10', 'SC 13D/A': 'text-chart-7 bg-chart-7/10',
    'SCHEDULE 13G': 'text-chart-7 bg-chart-7/10', 'SCHEDULE 13G/A': 'text-chart-7 bg-chart-7/10',
    'SCHEDULE 13D': 'text-chart-7 bg-chart-7/10', 'SCHEDULE 13D/A': 'text-chart-7 bg-chart-7/10',
    'CORRESP': 'text-text-muted bg-surface-tertiary',
    '424B3': 'text-chart-4 bg-chart-4/10', '424B5': 'text-chart-4 bg-chart-4/10',
    'DEFA14A': 'text-chart-8 bg-chart-8/10', 'DEF 14A': 'text-chart-8 bg-chart-8/10', 'PRE 14A': 'text-chart-8 bg-chart-8/10',
    '425': 'text-chart-8 bg-chart-8/10',
    'EFFECT': 'text-text-muted bg-surface-tertiary',
  };
  return colors[type] ?? 'text-text-muted bg-surface-tertiary';
}
