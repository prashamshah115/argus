import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import { AppProviders } from './providers/app-providers';
import { App } from './App';
import './globals.css';

const root = document.getElementById('root');
if (!root) throw new Error('Root element not found');

const Router = import.meta.env.VITE_TARGET === 'electron' ? HashRouter : BrowserRouter;

createRoot(root).render(
  <StrictMode>
    <Router>
      <AppProviders>
        <App />
      </AppProviders>
    </Router>
  </StrictMode>,
);
