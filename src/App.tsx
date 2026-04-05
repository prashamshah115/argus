import { Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from './components/layout/app-shell';
import { DashboardPage } from './pages/dashboard/page';
import { TickerPage } from './pages/ticker/page';
import { OptionsPage } from './pages/options/page';
import { ScreenerPage } from './pages/screener/page';
import { MacroPage } from './pages/macro/page';
import { ComparePage } from './pages/compare/page';
import { SignalsPage } from './pages/signals/page';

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
        <Route path="/compare" element={<ComparePage />} />
        <Route path="/signals" element={<SignalsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}
