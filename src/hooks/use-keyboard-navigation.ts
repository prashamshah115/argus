import { useState, useCallback, useEffect } from 'react';
import type { RefObject, KeyboardEvent } from 'react';

interface UseKeyboardNavigationOptions<T> {
  items: T[];
  onSelect: (item: T, index: number) => void;
  containerRef: RefObject<HTMLElement | null>;
  /** CSS selector used to locate row elements for auto-scroll. Default: '[data-nav-row]' */
  rowSelector?: string;
}

interface UseKeyboardNavigationResult {
  selectedIndex: number;
  setSelectedIndex: (idx: number) => void;
  onKeyDown: (e: KeyboardEvent) => void;
}

/**
 * Bloomberg-style keyboard navigation for data tables/lists.
 *
 * j / ↓  — move down
 * k / ↑  — move up
 * Enter  — select current item
 * Esc    — clear selection
 *
 * Only fires when the container element (or a child) has focus.
 * Never intercepts ⌘/Ctrl combos, so ⌘K and ⌘1-6 remain unaffected.
 */
export function useKeyboardNavigation<T>({
  items,
  onSelect,
  containerRef,
  rowSelector = '[data-nav-row]',
}: UseKeyboardNavigationOptions<T>): UseKeyboardNavigationResult {
  const [selectedIndex, setSelectedIndex] = useState(-1);

  // Reset selection when item list changes (e.g. filter/sort change)
  useEffect(() => {
    setSelectedIndex(-1);
  }, [items]);

  // Auto-scroll selected row into view
  useEffect(() => {
    if (selectedIndex < 0 || !containerRef.current) return;
    const rows = containerRef.current.querySelectorAll(rowSelector);
    const row = rows[selectedIndex];
    if (row) {
      row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [selectedIndex, containerRef, rowSelector]);

  const onKeyDown = useCallback(
    (e: KeyboardEvent) => {
      // Never interfere with ⌘K, ⌘1-6, or any Ctrl/Meta shortcut
      if (e.metaKey || e.ctrlKey) return;

      switch (e.key) {
        case 'j':
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex((prev) =>
            items.length === 0 ? -1 : Math.min(prev + 1, items.length - 1),
          );
          break;

        case 'k':
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex((prev) =>
            items.length === 0 ? -1 : Math.max(prev - 1, 0),
          );
          break;

        case 'Enter':
          if (selectedIndex >= 0 && selectedIndex < items.length) {
            e.preventDefault();
            onSelect(items[selectedIndex]!, selectedIndex);
          }
          break;

        case 'Escape':
          e.preventDefault();
          setSelectedIndex(-1);
          break;
      }
    },
    [items, selectedIndex, onSelect],
  );

  return { selectedIndex, setSelectedIndex, onKeyDown };
}
