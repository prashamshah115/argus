import { Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { TickerPage } from './pages/TickerPage';
import { OptionsPage } from './pages/OptionsPage';
import { ScreenerPage } from './pages/ScreenerPage';
import { MacroPage } from './pages/MacroPage';
import { ComparePage } from './pages/ComparePage';
import { SignalsPage } from './pages/SignalsPage';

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
