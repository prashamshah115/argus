# Regime Change Detector

**Goal:** Detect daily market regime shifts using equity options surfaces, cross-asset price behavior, and macro indicators — producing a regime label, state probabilities, and transition alerts.

---

## Why options make this different

Most regime detectors are built on price-only features — returns, vol, moving averages. These are inherently **lagging**: they detect a regime after it's established. The edge here is the options surface, which is forward-looking.

| Signal | What it captures | Lead time |
|---|---|---|
| IV term structure slope | Front month > back months (backwardation) = market pricing near-term fear | 1–5 days |
| 25Δ skew | Put skew steepening = smart money buying downside protection | 1–3 days |
| Vol risk premium (IV − HV) | IV >> HV = market expects a shift that hasn't happened; IV << HV = complacency | Concurrent to leading |
| GEX sign flip | Negative GEX = dealer short gamma = mechanically amplified moves | Same-day, structural |
| Put/call ratio trend | Sustained elevated P/C = hedging demand building | 1–5 day trend |

---

## Detectable regimes

The feature set should distinguish 4–5 daily states:

| # | Regime | Options signature | Cross-asset signature |
|---|---|---|---|
| 1 | **Low-vol trending** | IV low + contango + flat skew + positive GEX + low P/C | TLT stable, HYG tight, correlations normal |
| 2 | **High-vol risk-off** | IV spiking + backwardation + steep skew + negative GEX + elevated P/C | TLT rallying, HYG selling, GLD bid, correlations → 1.0 |
| 3 | **Vol compression / pre-breakout** | IV declining toward HV + flat term structure + GEX flipping + volume drying up | Cross-asset vol compressing, ranges narrowing |
| 4 | **Choppy / mean-reverting** | IV elevated but stable + HV > IV + moderate skew + GEX near zero | Sector dispersion high, no clear leadership |
| 5 | **Event/catalyst** | Front-month IV spike (backwardation) + unusual activity surge + volume >> OI + skew blow-out | Concentrated in specific names or sectors |

---

## Data requirements

### Options surfaces (ThetaData backfill)

| Ticker | Role | Period | Priority |
|---|---|---|---|
| **SPY** | Broad market regime anchor — deepest liquidity, cleanest surface | 2021-01-01 → present | **Highest — run first** |
| **QQQ** | Tech/growth regime — SPY vs QQQ divergence is itself a regime signal | 2021-01-01 → present | **High — extend existing 1Y backfill** |
| **IWM** | Small-cap proxy — SPY/IWM IV spread captures credit risk and risk appetite | 2021-01-01 → present | **High — completes the regime triangle** |
| NVDA | High-beta single-stock overlay — keep for ticker-specific layer later | Past 1Y (already done) | Keep as-is |

**Why 5 years (2021–2026), not 8:**
- 250 days/year × 5 = ~1,250 observations — comfortable for a 4–5 state HMM with 5–6 features (minimum ~800–1,000 needed).
- Options microstructure shifted around 2020 (0DTE explosion, retail flow, dealer gamma dynamics). Pre-2020 skew/GEX behavior may hurt more than help.
- 2021–2026 covers every regime we care about: meme mania, euphoria top, 2022 rate-hike sell-off, bear market rallies, AI breakout, vol compression, election event.

**Why these three, not commodity ETF options:**
- USO/WEAT/UNG options are thin, wide bid-ask, sparse strikes — IV and GEX will be noisy.
- Futures-roll ETF options conflate commodity vol with contango/backwardation roll yield.
- SPY + QQQ + IWM already capture the risk-on/risk-off axis. Commodities add more via price data (below) than via options.

### Cross-asset OHLCV (Schwab daily bars)

| Ticker | Asset class | Regime signal |
|---|---|---|
| **GLD** | Gold | Flight-to-safety, real rate regime, USD regime |
| **TLT** | 20Y+ Treasuries | Duration risk appetite, direct rates regime signal |
| **DBC** | Broad Commodities | Inflation/reflation vs disinflation |
| **UUP** | US Dollar Index | Dollar strength — drives global risk |
| **HYG** | High-yield corporate bonds | Credit stress — one of the best risk-off early warnings after options |

**Period:** 2021-01-01 → present. This is a trivial backfill via the existing Schwab pipeline.

**Why no commodity options:** We don't need USO/WEAT/UNG options surfaces — the OHLCV price behavior of GLD, DBC, and the macro ETFs provides orthogonal regime information without the data quality issues.

### Macro (already in ClickHouse)

- Treasury yields (2Y, 10Y, 30Y) and 2s10s spread
- CPI / inflation data
- Inflation expectations

---

## Feature vector (daily)

Each trading day produces a single feature vector. These divide into three groups:

### Options-derived features (per surface: SPY, QQQ, IWM)

| Feature | Source | Construction |
|---|---|---|
| ATM IV level | `getATMIVHistory` | ATM implied vol, raw |
| IV percentile rank | `getIVGauge` | Current IV rank vs trailing 1Y |
| Term structure slope | `getIVTermStructure` | Front month IV minus 3rd-month IV (positive = backwardation = fear) |
| 25Δ skew | `getSkewHistory` | 25Δ put IV minus 25Δ call IV |
| Vol risk premium | `getHVvsIV` | IV30 minus HV30 |
| GEX sign + magnitude | `getGEX` | Net gamma exposure, summarized as sign and log-magnitude |
| Put/call ratio | `getPutCallRatio` | 5-day moving average of daily P/C |

→ 7 features × 3 surfaces = 21 raw options features.

**Cross-surface features** (these are often more informative than single-surface levels):
- QQQ IV minus SPY IV (tech risk premium)
- IWM IV minus SPY IV (small-cap risk premium)
- SPY term structure slope minus QQQ term structure slope (divergence)

→ +3 cross-surface features.

### Cross-asset features (from OHLCV of GLD, TLT, DBC, UUP, HYG)

| Feature | Construction |
|---|---|
| Daily returns | 5 tickers = 5 features |
| 20-day realized vol | Rolling StdDev(returns) × √252, per ticker |
| 60-day rolling correlation to SPY | Per ticker — when GLD correlates positively with SPY, it's a different regime |
| HYG − TLT return spread | Widening = credit stress = risk-off forming |
| GLD/DBC ratio momentum | Gold outperforming broad commodities = deflationary fear |

→ ~12–15 cross-asset features.

### Macro features

| Feature | Construction |
|---|---|
| 2s10s spread level | 10Y minus 2Y yield |
| 2s10s 20-day change | Momentum of the spread |
| 10Y yield 20-day change | Rate direction |

→ 3 macro features.

### Total: ~40 raw features → PCA compress to 8–10

The raw feature count (~40) is too high for a 4–5 state HMM on 1,250 observations. PCA-compress to 8–10 components that capture >90% variance. The first few components will likely map to interpretable axes:
- PC1: broad risk-on / risk-off
- PC2: vol level regime
- PC3: rates/inflation regime
- PC4: credit/equity divergence

---

## Model architecture

### Layer 1: Threshold detector (v0 — interpretable, immediate)

Pure rules, no ML. Normalize each feature to z-scores over a 60-day rolling window. Fire alerts on combinations:

| Rule | Interpretation |
|---|---|
| Term structure inverts AND skew > 2σ AND GEX < 0 | Risk-off transition |
| IV percentile < 20 AND term structure steep contango AND HYG tight | Low-vol trending |
| IV declining toward HV AND volume drying up AND cross-asset vol compressing | Pre-breakout compression |
| HYG spread widening AND TLT rallying AND GLD bid AND P/C rising | Credit stress / flight to safety |

This gets 60–70% of the value immediately and is fully debuggable. It also serves as a sanity check for the statistical model.

### Layer 2: Hidden Markov Model (v1 — probabilistic)

```
                    ┌─────────────────────────────────────┐
                    │         Hidden States (4–5)          │
                    │  S1: Low-vol trending                │
                    │  S2: High-vol risk-off               │
                    │  S3: Vol compression / pre-breakout  │
                    │  S4: Choppy / mean-reverting         │
                    │  (S5: Event/catalyst)                │
                    └──────────────┬──────────────────────┘
                                   │
                    Transition matrix A (learned)
                    P(state_t | state_{t-1})
                                   │
                    ┌──────────────▼──────────────────────┐
                    │     Emission Model (Gaussian)        │
                    │  Each state emits feature vectors    │
                    │  from a multivariate Gaussian with   │
                    │  learned mean μ_k and covariance Σ_k │
                    └──────────────┬──────────────────────┘
                                   │
                    ┌──────────────▼──────────────────────┐
                    │    Observed Feature Vector (daily)    │
                    │  PCA-compressed: 8–10 dimensions      │
                    └─────────────────────────────────────┘
```

**Why HMM:**
- Naturally models temporal persistence (regimes are sticky — the transition matrix captures this).
- Outputs state probabilities, not just a hard label. You get P(risk-off) = 0.73 rather than a binary flag.
- The transition matrix gives P(regime shift tomorrow | today's state) — the core output we want.
- Gaussian emissions on PCA features are a natural fit — regime states really do cluster in feature space.

**Training:** Fit via Expectation-Maximization on the full 5-year history. Start with 4 states (easier to converge), add a 5th only if BIC improves.

**Inference:** Viterbi decoding for the most likely state sequence; forward algorithm for daily state probabilities.

### Layer 3 (future): Bayesian Online Changepoint Detection

BOCPD runs forward-only, doesn't need retraining, and outputs a **run length distribution** — a probability over "how many days since the last regime change." This is complementary to the HMM:

- HMM tells you *which* regime you're in and the probability of switching.
- BOCPD tells you *when* the last change happened and how confident it is that a new change is occurring right now.

Run both in parallel for a richer signal.

---

## Output (per day)

| Field | Type | Description |
|---|---|---|
| `date` | string | Trading date |
| `regime` | int (1–5) | Most likely regime (Viterbi) |
| `regime_label` | string | Human-readable label |
| `state_probabilities` | float[5] | P(state_k) for each regime |
| `transition_alert` | bool | True if P(switch) > threshold (e.g., 0.3) |
| `transition_target` | int | Most likely next regime if switching |
| `run_length` | int | Days in current regime |
| `run_length_confidence` | float | BOCPD confidence in current run |
| `threshold_flags` | string[] | Which Layer 1 rules fired (interpretability) |

---

## Validation strategy

With 5 years of data, proper out-of-sample testing matters:

**Walk-forward validation:**
1. Train HMM on 2021-01-01 → 2023-06-30 (~625 obs)
2. Run inference on 2023-07-01 → 2024-06-30 (~250 obs)
3. Retrain on 2021-01-01 → 2024-06-30 (~875 obs)
4. Run inference on 2024-07-01 → present

**What to measure:**
- Do the learned states map to interpretable regimes? (Inspect emission means.)
- Do state transitions lead price moves or lag them? (Cross-correlation of P(risk-off) vs SPY returns at lag -1, -2, -3 days.)
- Does the transition alert fire *before* vol events? (Overlay on realized vol spikes.)
- Regime persistence: states should last 5–30 days on average, not flip daily (that means noise, not signal).

**Not a backtest:** This is a regime *descriptor*, not a trading signal directly. Validation is about whether the states are meaningful and transitions are timely, not about P&L.

---

## Integration into Argus

The regime detector outputs become a new data domain in the app:

- **Dashboard widget:** Current regime badge + state probability bar + days-in-regime counter
- **Overlay on price charts:** Background shading by regime (color per state) on the Ticker page candlestick chart
- **Options page enrichment:** Regime context next to the IV gauge — "IV is in the 85th percentile, and the model assigns 68% probability to risk-off regime"
- **Transition alerts:** Toast or sidebar notification when P(switch) exceeds threshold

---

## Backfill summary

| What | Tickers | Period | Pipeline | Priority |
|---|---|---|---|---|
| Options surfaces | SPY | 2021–present | ThetaData | **Run now** |
| Options surfaces | QQQ | extend to 2021 | ThetaData | **Run now** |
| Options surfaces | IWM | 2021–present | ThetaData | **Run now** |
| Daily OHLCV | GLD, TLT, DBC, UUP, HYG | 2021–present | Schwab | Trivial — run today |
| Macro | Already in ClickHouse | Already done | — | — |
| Options surfaces | NVDA | Past 1Y | Already done | Keep as-is |
