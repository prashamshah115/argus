import { useMemo } from 'react';
import { useLocation, matchPath } from 'react-router-dom';
import type { PageContext } from '@/types/agent';

/**
 * Static list of route patterns mirroring src/App.tsx.
 * Update when adding or renaming routes — used to derive the route pattern
 * (e.g. /ticker/AAPL → /ticker/:ticker) for AI page-context injection.
 */
const ROUTE_PATTERNS = [
  '/',
  '/ticker/:ticker',
  '/options',
  '/options/:underlying',
  '/screener',
  '/macro',
  '/commodities',
  '/commodities/linkage',
  '/commodities/:ticker',
  '/compare',
  '/signals',
  '/rotation',
  '/chat',
];

function resolveRoute(pathname: string): { route: string; params: Record<string, string | undefined> } {
  for (const pattern of ROUTE_PATTERNS) {
    const match = matchPath(pattern, pathname);
    if (match) {
      return { route: pattern, params: match.params };
    }
  }
  return { route: pathname, params: {} };
}

/**
 * Returns the current PageContext, recomputed when the route changes.
 * Drives the system message injected into each AI Agent turn.
 */
export function usePageContext(): PageContext {
  const location = useLocation();
  return useMemo(() => {
    const { route, params } = resolveRoute(location.pathname);
    return {
      route,
      pathname: location.pathname,
      params,
    };
  }, [location.pathname]);
}
