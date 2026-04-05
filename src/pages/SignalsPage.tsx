import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './SignalsPage.css';
import { rawQuery } from '../lib/sdk';
import { formatCurrency, formatPercent, formatLargeNumber } from '@dataplat/sdk';

interface HighLow {
  ticker: string;
  name: string;
  close: number;
  changePct: number;
  volume: number;
}

interface DividendChange {
  ticker: string;
  name: string;
  prevAmount: number;
  latestAmount: number;
  changePct: number;
  exDate: string;
}

export function SignalsPage() {
  const navigate = useNavigate();
  const [highs, setHighs] = useState<HighLow[]>([]);
  const [lows, setLows] = useState<HighLow[]>([]);
  const [divChanges, setDivChanges] = useState<DividendChange[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        // 52-week highs: latest close > max close over trailing 252 days (excluding today)
        const highsResult = await rawQuery<{
          ticker: string; name: string; close: number; change_pct: number; volume: number;
        }>(`
          WITH latest AS (
            SELECT ticker,
                   argMax(close, day) as close,
                   argMax(toFloat64(total_volume), day) as volume,
                   max(day) as last_day
            FROM ohlcv_daily_mv
            WHERE day >= today() - 5
            GROUP BY ticker
          ),
          prev AS (
            SELECT ticker, argMax(close, day) as prev_close
            FROM ohlcv_daily_mv
            WHERE day >= today() - 10 AND day < (SELECT max(day) FROM ohlcv_daily_mv WHERE day >= today() - 5)
            GROUP BY ticker
          ),
          yr AS (
            SELECT ticker, max(close) as max_close
            FROM ohlcv_daily_mv
            WHERE day >= today() - 252 AND day < today() - 1
            GROUP BY ticker
          )
          SELECT l.ticker, coalesce(u.name, '') as name, l.close,
                 round((l.close - p.prev_close) / p.prev_close * 100, 2) as change_pct,
                 l.volume
          FROM latest l
          JOIN yr y ON l.ticker = y.ticker
          LEFT JOIN prev p ON l.ticker = p.ticker
          LEFT JOIN (SELECT ticker, name FROM universe FINAL) u ON l.ticker = u.ticker
          WHERE l.close >= y.max_close AND u.name != ''
          ORDER BY change_pct DESC
          LIMIT 25
        `);
        setHighs(highsResult.rows.map((r) => ({
          ticker: r.ticker, name: r.name, close: r.close,
          changePct: r.change_pct, volume: r.volume,
        })));

        // 52-week lows
        const lowsResult = await rawQuery<{
          ticker: string; name: string; close: number; change_pct: number; volume: number;
        }>(`
          WITH latest AS (
            SELECT ticker,
                   argMax(close, day) as close,
                   argMax(toFloat64(total_volume), day) as volume,
                   max(day) as last_day
            FROM ohlcv_daily_mv
            WHERE day >= today() - 5
            GROUP BY ticker
          ),
          prev AS (
            SELECT ticker, argMax(close, day) as prev_close
            FROM ohlcv_daily_mv
            WHERE day >= today() - 10 AND day < (SELECT max(day) FROM ohlcv_daily_mv WHERE day >= today() - 5)
            GROUP BY ticker
          ),
          yr AS (
            SELECT ticker, min(close) as min_close
            FROM ohlcv_daily_mv
            WHERE day >= today() - 252 AND day < today() - 1
            GROUP BY ticker
          )
          SELECT l.ticker, coalesce(u.name, '') as name, l.close,
                 round((l.close - p.prev_close) / p.prev_close * 100, 2) as change_pct,
                 l.volume
          FROM latest l
          JOIN yr y ON l.ticker = y.ticker
          LEFT JOIN prev p ON l.ticker = p.ticker
          LEFT JOIN (SELECT ticker, name FROM universe FINAL) u ON l.ticker = u.ticker
          WHERE l.close <= y.min_close AND u.name != ''
          ORDER BY change_pct ASC
          LIMIT 25
        `);
        setLows(lowsResult.rows.map((r) => ({
          ticker: r.ticker, name: r.name, close: r.close,
          changePct: r.change_pct, volume: r.volume,
        })));

        // Dividend changes
        const divResult = await rawQuery<{
          ticker: string; name: string; prev_amount: number; latest_amount: number;
          div_change_pct: number; ex_date: string;
        }>(`
          WITH ranked AS (
            SELECT ticker, cash_amount, ex_dividend_date,
                   row_number() OVER (PARTITION BY ticker ORDER BY ex_dividend_date DESC) as rn
            FROM dividends
            WHERE ex_dividend_date >= today() - 365
          )
          SELECT r1.ticker, u.name,
                 r2.cash_amount as prev_amount,
                 r1.cash_amount as latest_amount,
                 round((r1.cash_amount - r2.cash_amount) / r2.cash_amount * 100, 1) as div_change_pct,
                 toString(r1.ex_dividend_date) as ex_date
          FROM ranked r1
          JOIN ranked r2 ON r1.ticker = r2.ticker AND r1.rn = 1 AND r2.rn = 2
          LEFT JOIN universe u ON r1.ticker = u.ticker
          WHERE r2.cash_amount > 0 AND r1.cash_amount != r2.cash_amount
          ORDER BY abs(r1.cash_amount - r2.cash_amount) / r2.cash_amount DESC
          LIMIT 30
        `);
        setDivChanges(divResult.rows.map((r) => ({
          ticker: r.ticker, name: r.name,
          prevAmount: r.prev_amount, latestAmount: r.latest_amount,
          changePct: r.div_change_pct, exDate: r.ex_date,
        })));
      } catch (err) {
        console.error('Signals load failed:', err);
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  if (loading) {
    return (
      <div className="signals-page">
        <div className="signals-loading">
          <div className="pulse-bar" style={{ width: '70%' }} />
          <div className="pulse-bar" style={{ width: '50%' }} />
        </div>
      </div>
    );
  }

  return (
    <div className="signals-page">
      <h1 className="signals-title">Signals</h1>

      {/* 52-Week Highs & Lows */}
      <div className="signals-hilo-row">
        <div className="card signals-list-card signals-highs">
          <div className="section-label accent-up">NEW 52-WEEK HIGHS</div>
          <div className="signals-list">
            {highs.length === 0 ? (
              <div className="signals-empty">No new highs today</div>
            ) : highs.map((h, i) => (
              <button key={h.ticker} className="signal-row" onClick={() => navigate(`/ticker/${h.ticker}`)}>
                <span className="signal-rank">{i + 1}</span>
                <span className="signal-ticker">{h.ticker}</span>
                <span className="signal-name">{h.name.slice(0, 20)}</span>
                <span className="signal-price">{formatCurrency(h.close)}</span>
                <span className={`signal-change ${h.changePct >= 0 ? 'up' : 'down'}`}>
                  {h.changePct >= 0 ? '+' : ''}{h.changePct.toFixed(2)}%
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="card signals-list-card signals-lows">
          <div className="section-label accent-down">NEW 52-WEEK LOWS</div>
          <div className="signals-list">
            {lows.length === 0 ? (
              <div className="signals-empty">No new lows today</div>
            ) : lows.map((l, i) => (
              <button key={l.ticker} className="signal-row" onClick={() => navigate(`/ticker/${l.ticker}`)}>
                <span className="signal-rank">{i + 1}</span>
                <span className="signal-ticker">{l.ticker}</span>
                <span className="signal-name">{l.name.slice(0, 20)}</span>
                <span className="signal-price">{formatCurrency(l.close)}</span>
                <span className={`signal-change ${l.changePct >= 0 ? 'up' : 'down'}`}>
                  {l.changePct >= 0 ? '+' : ''}{l.changePct.toFixed(2)}%
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Dividend Changes */}
      <div className="card signals-div-card">
        <div className="section-label">DIVIDEND CHANGES · LAST 12 MONTHS</div>
        {divChanges.length === 0 ? (
          <div className="signals-empty">No dividend changes found</div>
        ) : (
          <table className="signals-div-tbl">
            <thead>
              <tr>
                <th className="sig-th">Ticker</th>
                <th className="sig-th">Name</th>
                <th className="sig-th r">Previous</th>
                <th className="sig-th r">Latest</th>
                <th className="sig-th r">Change</th>
                <th className="sig-th r">Ex-Date</th>
              </tr>
            </thead>
            <tbody>
              {divChanges.map((d, i) => (
                <tr
                  key={`${d.ticker ?? i}-${d.exDate}-${i}`}
                  className={`sig-div-row ${d.changePct > 0 ? 'div-increase' : 'div-decrease'}`}
                  onClick={() => navigate(`/ticker/${d.ticker}`)}
                >
                  <td className="sig-td sig-ticker">{d.ticker}</td>
                  <td className="sig-td sig-name">{d.name.slice(0, 25)}</td>
                  <td className="sig-td r mono">${d.prevAmount.toFixed(4)}</td>
                  <td className="sig-td r mono">${d.latestAmount.toFixed(4)}</td>
                  <td className={`sig-td r mono ${d.changePct > 0 ? 'up' : 'down'}`}>
                    {d.changePct > 0 ? '▲' : '▼'} {Math.abs(d.changePct).toFixed(1)}%
                  </td>
                  <td className="sig-td r mono dim">{d.exDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
