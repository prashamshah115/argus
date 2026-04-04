import { useState, useEffect, useRef, useCallback } from 'react';
import './Topbar.css';
import { useNavigate } from 'react-router-dom';
import { ping, searchTickers } from '../../lib/sdk';
import type { UniverseEntry } from '@dataplat/sdk';
import { formatLargeNumber } from '@dataplat/sdk';
import { Search, Wifi, WifiOff } from 'lucide-react';

export function Topbar() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<UniverseEntry[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(-1);
  const [connected, setConnected] = useState<boolean | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Connection check
  useEffect(() => {
    ping().then(setConnected).catch(() => setConnected(false));
    const interval = setInterval(() => {
      ping().then(setConnected).catch(() => setConnected(false));
    }, 30_000);
    return () => clearInterval(interval);
  }, []);

  // Debounced search
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.length < 1) {
      setResults([]);
      setShowDropdown(false);
      return;
    }
    debounceRef.current = setTimeout(() => {
      searchTickers(query, 10)
        .then((r) => {
          setResults(r);
          setShowDropdown(r.length > 0);
          setSelectedIdx(-1);
        })
        .catch(() => setResults([]));
    }, 150);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query]);

  // Click outside to close
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node) &&
          inputRef.current && !inputRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const selectTicker = useCallback((ticker: string) => {
    navigate(`/ticker/${ticker}`);
    setQuery('');
    setShowDropdown(false);
    setResults([]);
    inputRef.current?.blur();
  }, [navigate]);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!showDropdown || results.length === 0) {
      if (e.key === 'Enter' && query.trim()) {
        selectTicker(query.trim().toUpperCase());
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIdx((i) => Math.min(i + 1, results.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIdx((i) => Math.max(i - 1, -1));
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIdx >= 0 && results[selectedIdx]) {
          selectTicker(results[selectedIdx].ticker);
        } else if (query.trim()) {
          selectTicker(query.trim().toUpperCase());
        }
        break;
      case 'Escape':
        setShowDropdown(false);
        inputRef.current?.blur();
        break;
    }
  }

  return (
    <header className="titlebar-drag topbar">
      {/* macOS traffic light spacer */}
      <div style={{ width: 70 }} />

      {/* Search */}
      <div className="titlebar-no-drag search-wrap">
        <Search size={14} className="search-icon" />
        <input
          ref={inputRef}
          type="text"
          placeholder="Search ticker or company..."
          value={query}
          onChange={(e) => setQuery(e.target.value.toUpperCase())}
          onKeyDown={handleKeyDown}
          onFocus={() => { if (results.length > 0) setShowDropdown(true); }}
          className="search-input"
        />

        {showDropdown && results.length > 0 && (
          <div ref={dropdownRef} className="search-dropdown">
            {results.map((r, i) => (
              <button
                key={r.ticker}
                className={`search-result ${i === selectedIdx ? 'selected' : ''}`}
                onClick={() => selectTicker(r.ticker)}
                onMouseEnter={() => setSelectedIdx(i)}
              >
                <span className="sr-ticker">{r.ticker}</span>
                <span className="sr-name">{r.name}</span>
                {r.marketCap != null && r.marketCap > 0 && (
                  <span className="sr-mcap">{formatLargeNumber(r.marketCap)}</span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      <div style={{ flex: 1 }} />

      {/* Connection */}
      <div className="titlebar-no-drag conn-status">
        {connected === true ? <Wifi size={12} /> : connected === false ? <WifiOff size={12} /> : null}
        <span>{connected === true ? 'CONNECTED' : connected === false ? 'DISCONNECTED' : '...'}</span>
      </div>
    </header>
  );
}
