import { Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { AppShell } from './components/layout/app-shell';
import { DashboardPage } from './pages/dashboard/page';
import { TickerPage } from './pages/ticker/page';
import { OptionsPage } from './pages/options/page';
import { ScreenerPage } from './pages/screener/page';
import { MacroPage } from './pages/macro/page';
import { ComparePage } from './pages/compare/page';
import { SignalsPage } from './pages/signals/page';
import { RotationPage } from './pages/rotation/page';
import { ChatPage } from './pages/chat/page';
import { Skeleton } from './components/ui/skeleton';

const CommoditiesPage = lazy(() => import('./pages/commodities/page').then(m => ({ default: m.CommoditiesPage })));
const CommodityDetailPage = lazy(() => import('./pages/commodities/detail-page').then(m => ({ default: m.CommodityDetailPage })));
const CommodityLinkagePage = lazy(() => import('./pages/commodities/linkage-page').then(m => ({ default: m.CommodityLinkagePage })));

export function App() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/ticker/:ticker" element={<TickerPage />} />
        <Route path="/options" element={<OptionsPage />} />
        <Route path="/options/:underlying" element={<OptionsPage />} />
        <Route path="/screener" element={<ScreenerPage />} />
        <Route path="/macro" element={<MacroPage />} />
        <Route
          path="/commodities"
          element={
            <Suspense fallback={<div className="p-6"><Skeleton className="h-12 w-full" /></div>}>
              <CommoditiesPage />
            </Suspense>
          }
        />
        <Route
          path="/commodities/linkage"
          element={
            <Suspense fallback={<div className="p-6"><Skeleton className="h-12 w-full" /></div>}>
              <CommodityLinkagePage />
            </Suspense>
          }
        />
        <Route
          path="/commodities/:ticker"
          element={
            <Suspense fallback={<div className="p-6"><Skeleton className="h-12 w-full" /></div>}>
              <CommodityDetailPage />
            </Suspense>
          }
        />
        <Route path="/compare" element={<ComparePage />} />
        <Route path="/signals" element={<SignalsPage />} />
        <Route path="/rotation" element={<RotationPage />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}
