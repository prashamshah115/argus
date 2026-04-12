const { contextBridge, ipcRenderer } = require('electron');

/**
 * Expose a narrow, typed API to the renderer via context bridge.
 * Credentials never leave the main process.
 *
 * NOTE: This file MUST use require() — Electron's sandboxed preload
 * does not support ESM import statements.
 */

const ALLOWED_CHANNELS = [
  'argus:ohlcv:get',
  'argus:ohlcv:multi',
  'argus:ohlcv:returns',
  'argus:ohlcv:latest',
  'argus:financials:get',
  'argus:financials:metric',
  'argus:universe:list',
  'argus:universe:search',
  'argus:universe:detail',
  'argus:universe:sectors',
  'argus:dividends:get',
  'argus:dividends:calendar',
  'argus:splits:get',
  'argus:macro:yields',
  'argus:macro:yieldcurve',
  'argus:macro:inflation',
  'argus:macro:labor',
  'argus:macro:inflexp',
  'argus:options:chain',
  'argus:options:expirations',
  'argus:options:ivsurface',
  'argus:options:ivskew',
  'argus:options:greeks',
  'argus:options:ivhistory',
  'argus:options:oi',
  'argus:options:volume',
  'argus:options:flowsurface',
  'argus:market:movers',
  'argus:market:active',
  'argus:market:sectors',
  'argus:market:sparklines',
  'argus:market:treemap',
  'argus:market:momentum',
  'argus:market:screener',
  'argus:market:correlation',
  'argus:deriv:ivhistory',
  'argus:deriv:ivgauge',
  'argus:deriv:pcratio',
  'argus:deriv:gex',
  'argus:deriv:termstructure',
  'argus:deriv:skew',
  'argus:deriv:unusual',
  'argus:deriv:volgtoi',
  'argus:deriv:chain',
  'argus:deriv:hviv',
  'argus:deriv:oiwalls',
  'argus:sql:query',
  'argus:sql:schema',
  'argus:signals:breadth',
  'argus:signals:hilo-counts',
  'argus:signals:highs',
  'argus:signals:lows',
  'argus:signals:div-changes',
  'argus:signals:insider-buys',
  'argus:signals:upcoming-divs',
  'argus:sec:insider-trades',
  'argus:sec:insider-monthly',
  'argus:sec:holders',
  'argus:sec:events',
  'argus:sec:filings',
  'argus:sec:dilution',
  'argus:sec:dilution-timeseries',
  'argus:status:ping',
];

contextBridge.exposeInMainWorld('argus', {
  invoke: (channel: string, data?: unknown): Promise<unknown> => {
    if (!ALLOWED_CHANNELS.includes(channel)) {
      return Promise.reject(new Error(`IPC channel not allowed: ${channel}`));
    }
    return ipcRenderer.invoke(channel, data);
  },
});
