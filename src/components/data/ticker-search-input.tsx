import { useState, useEffect, useRef } from 'react';
import { Plus } from 'lucide-react';
import { searchTickers } from '@/lib/sdk';
import type { UniverseEntry } from '@dataplat/sdk';
import { cn } from '@/lib/utils';

interface TickerSearchInputProps {
  onSelect: (ticker: string) => void;
  excludeTickers?: string[];
  placeholder?: string;
  className?: string;
  dropdownAlign?: 'left' | 'right';
}

export function TickerSearchInput({
  onSelect,
  excludeTickers = [],
  placeholder = 'Add ticker',
  className,
  dropdownAlign = 'left',
}: TickerSearchInputProps) {
  const [input, setInput] = useState('');
  const [suggestions, setSuggestions] = useState<UniverseEntry[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);

  // Use ref so the search callback always sees the latest excluded list
  // without making it a useEffect dependency (avoids spurious re-searches).
  const excludeRef = useRef(excludeTickers);
  useEffect(() => { excludeRef.current = excludeTickers; });

  const blurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (blurTimerRef.current !== null) clearTimeout(blurTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (input.length < 1) {
      setSuggestions([]);
      setFocusedIndex(-1);
      return;
    }
    const timer = setTimeout(() => {
      void searchTickers(input, 6).then((results) => {
        setSuggestions(results.filter((s) => !excludeRef.current.includes(s.ticker)));
        setFocusedIndex(-1);
        setShowDropdown(true);
      });
    }, 150);
    return () => clearTimeout(timer);
  }, [input]);

  function select(ticker: string) {
    onSelect(ticker);
    setInput('');
    setSuggestions([]);
    setShowDropdown(false);
    setFocusedIndex(-1);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setFocusedIndex((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setFocusedIndex((i) => Math.max(i - 1, -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const focused = suggestions[focusedIndex];
      if (focused !== undefined) {
        select(focused.ticker);
      } else if (input.trim()) {
        select(input.trim().toUpperCase());
      }
    } else if (e.key === 'Escape') {
      setShowDropdown(false);
      setFocusedIndex(-1);
    }
  }

  function handleFocus() {
    if (blurTimerRef.current !== null) clearTimeout(blurTimerRef.current);
    if (suggestions.length > 0) setShowDropdown(true);
  }

  function handleBlur() {
    blurTimerRef.current = setTimeout(() => setShowDropdown(false), 150);
  }

  return (
    <div className={cn('relative', className)}>
      <div className="flex items-center gap-1 rounded-pill bg-surface-tertiary border border-border-default px-2.5 py-1">
        <Plus size={12} strokeWidth={1.8} className="text-text-muted shrink-0" />
        <input
          placeholder={placeholder}
          value={input}
          onChange={(e) => setInput(e.target.value.toUpperCase())}
          onKeyDown={handleKeyDown}
          onFocus={handleFocus}
          onBlur={handleBlur}
          className="bg-transparent border-none outline-none text-text-primary font-mono text-[12px] w-20 placeholder:text-text-muted placeholder:font-sans"
        />
      </div>
      {showDropdown && suggestions.length > 0 && (
        <div
          className={cn(
            'absolute top-full mt-1 min-w-[220px] rounded-lg border border-border-default bg-surface-secondary z-50 overflow-hidden',
            dropdownAlign === 'right' ? 'right-0' : 'left-0',
          )}
        >
          {suggestions.map((s, i) => (
            <button
              key={s.ticker}
              onMouseDown={() => select(s.ticker)}
              className={cn(
                'flex items-center gap-2 w-full px-3 py-2 text-left bg-transparent border-none cursor-pointer transition-colors duration-[80ms]',
                i === focusedIndex ? 'bg-surface-hover' : 'hover:bg-surface-tertiary',
              )}
            >
              <span className="font-mono text-[13px] font-bold text-text-primary min-w-[50px]">
                {s.ticker}
              </span>
              <span className="text-[12px] text-text-muted truncate">{s.name.slice(0, 25)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
