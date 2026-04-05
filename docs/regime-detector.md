# Regime Change Detector v2

**Goal:** Detect daily market regime shifts using equity options surfaces, cross-asset price behavior, and macro indicators — producing a regime label, state probabilities, transition alerts, and a calibrated forward trading signal.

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
| **0DTE put/call ratio** | **Same-day retail/institutional fear signal with no equivalent in traditional data** | **Same-day** |
| **Overnight gap** | **Regime transitions often announce in futures before market open** | **Pre-market** |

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

**Period:** 2021-01-01 → present. Trivial backfill via the existing Schwab pipeline.

**Why no commodity options:** We don't need USO/WEAT/UNG options surfaces — the OHLCV price behavior of GLD, DBC, and the macro ETFs provides orthogonal regime information without the data quality issues.

### Macro (already in ClickHouse)

- Treasury yields (2Y, 10Y, 30Y) and 2s10s spread
- CPI / inflation data
- Inflation expectations

---

## Feature vector (daily)

Each trading day produces a single feature vector divided into four groups.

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

**Cross-surface features** (often more informative than single-surface levels):
- QQQ IV minus SPY IV (tech risk premium)
- IWM IV minus SPY IV (small-cap risk premium)
- SPY term structure slope minus QQQ term structure slope (divergence)

→ +3 cross-surface features.

### 0DTE features (NEW — SPY only to start)

The 0DTE explosion post-2020 created a new intraday fear/greed signal that doesn't exist in traditional options data. These should be treated as a separate feature group because their behavior differs structurally from standard options.

| Feature | Construction | Why it matters |
|---|---|---|
| 0DTE volume as % of total SPY options volume | `0DTE_vol / total_vol` | Elevated = heightened same-day directional activity |
| 0DTE GEX | Net gamma from 0DTE contracts only | Separates daily dealer hedging mechanics from multi-day positioning |
| 0DTE put/call ratio | Put volume / call volume, 0DTE only | Purer same-day fear signal than all-expiry P/C |
| 0DTE skew | 0DTE 25Δ put IV minus 25Δ call IV | Fast-moving tail risk indicator |

→ +4 features.

**Note:** 0DTE data is only meaningful from ~2022 onward when volume became structurally significant. Use a date mask when including these features in HMM training to avoid distorting earlier observations.

### Overnight / gap features (NEW)

Regime transitions frequently announce themselves in overnight futures before the cash open. This feature group is entirely absent from the original design and adds meaningful lead time.

| Feature | Construction | Source |
|---|---|---|
| SPY overnight return | `(open_t - close_{t-1}) / close_{t-1}` | 1-min equity data (pre-market) |
| Pre-market volume ratio | Pre-market volume / 20-day avg pre-market volume | 1-min equity data |
| VIX futures term structure | `/VX` front month minus back month | Requires separate futures feed or CBOE data |
| SPY pre-market high-low range | Normalized by ATR | 1-min equity data (4am–9:30am) |

→ +4 features (3 if skipping /VX).

**ClickHouse note:** These are computable from your existing 1-min equity materialized views. Add a pre-market materialized view (4:00–9:29am window) to make this a single join.

```sql
-- Add this materialized view
CREATE MATERIALIZED VIEW premarket_features
ENGINE = AggregatingMergeTree()
AS SELECT
    toDate(timestamp) AS date,
    symbol,
    first_value(open) AS premarket_open,
    max(high) AS premarket_high,
    min(low) AS premarket_low,
    last_value(close) AS premarket_close,
    sum(volume) AS premarket_volume
FROM equity_1min
WHERE toHour(timestamp) < 9
   OR (toHour(timestamp) = 9 AND toMinute(timestamp) < 30)
GROUP BY date, symbol;
```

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

### Total: ~45 raw features → PCA compress to 8–10

The raw feature count (~45) is too high for a 4–5 state HMM on 1,250 observations. PCA-compress to 8–10 components capturing >90% variance. The first few components will likely map to interpretable axes:
- PC1: broad risk-on / risk-off
- PC2: vol level regime
- PC3: rates/inflation regime
- PC4: credit/equity divergence
- PC5: intraday/overnight activity level (new — driven by 0DTE and gap features)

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
| **0DTE P/C > 2σ AND overnight gap down AND pre-market volume > 2x avg** | **Intraday risk-off accelerating** |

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
                    │     Emission Model                   │
                    │  Each state emits feature vectors    │
                    │  Default: Multivariate Gaussian      │
                    │  Preferred: GMM per state (see note) │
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

**Emission model — use GMM, not plain Gaussian:**
Standard Gaussian emissions assume each regime's feature distribution is roughly elliptical. In practice, high-vol risk-off and event/catalyst states have fat-tailed, skewed distributions — exactly where Gaussian assumptions break down most. Use a **Gaussian Mixture Model (GMM) emission** per state (2–3 mixture components per state is sufficient), or at minimum a Student-t emission.

```python
from hmmlearn import hmm

# GMM emission HMM — more robust for fat-tailed regime states
model = hmm.GMMHMM(
    n_components=4,        # number of hidden states
    n_mix=2,               # mixture components per state
    covariance_type="full",
    n_iter=100
)
model.fit(X_pca)  # X_pca: (T, 8-10) array of PCA-compressed daily features
```

**Training:** Fit via Expectation-Maximization on the full 5-year history. Start with 4 states (easier to converge), add a 5th only if BIC improves.

**Inference:** Viterbi decoding for the most likely state sequence; forward algorithm for daily state probabilities.

---

### Layer 2.5: Supervised Signal Model (NEW — converts descriptor into trading signal)

This is the layer that turns the regime detector into an actionable trading system.

**The key distinction:**

| | HMM (Layer 2) | Supervised Model (Layer 2.5) |
|---|---|---|
| What it learns | Which features cluster together | Which feature combinations predict outcomes |
| Labels | None — self-organizing | Forward vol expansion, returns |
| Output | "You're in state 3" | "68% probability of vol expansion in 3 days" |
| Use case | Regime classification | Trading signal generation |

The HMM is unsupervised — it finds structure in feature space but has no direct connection to future outcomes. The supervised model learns: *given this regime state and these features, what actually happens to returns and vol over the next N days?*

**How it works — HMM outputs become features:**

```
PCA features (8-10 dims)
        +                   →   LightGBM Signal Model   →   P(vol expansion)
HMM state probabilities (5)                                  P(positive return)
        +                                                     Regime conviction score
Run length + transition alert
```

The HMM outputs slot directly into the feature matrix alongside the raw options/cross-asset features. This stacking architecture means the supervised model can learn: "state 3 with run length > 10 days and rising 0DTE put flow → elevated vol expansion probability."

**Training labels — use vol expansion as the primary target:**

```python
import lightgbm as lgb
import numpy as np

# Label: did realized vol expand >30% over the next 5 days?
# Computed from your 1-min equity data in ClickHouse
y_vol_expansion = (realized_vol_t5 > realized_vol_t0 * 1.3).astype(int)

# Secondary label: directional
y_forward_return_sign = np.sign(returns_next_3d)

# Feature matrix: HMM outputs + raw options/cross-asset features
X = pd.concat([
    hmm_state_probs,          # P(state_1..5) — from Layer 2
    transition_alert,         # bool — from Layer 2
    run_length,               # days in current regime — from Layer 2
    raw_options_features,     # IV rank, skew, GEX, 0DTE features
    overnight_gap_features,   # NEW — overnight return, pre-market vol
    cross_asset_features,     # TLT, HYG, GLD returns
    macro_features,           # yield curve, rate momentum
], axis=1)

# Weight recent observations more heavily
# (critical — regime dynamics shifted materially in 2022 and 2024)
time_weights = np.exp(0.001 * np.arange(len(X_train)))

model = lgb.LGBMClassifier(
    n_estimators=200,
    max_depth=4,            # shallow — prevents overfitting on ~1,000 obs
    learning_rate=0.05,
    subsample=0.8
)
model.fit(X_train, y_train, sample_weight=time_weights)
```

**Why vol expansion as the primary label:**
- Directly tradeable — long vol when P(expansion) is high, short vol when low
- Precisely computable from your 1-min realized vol data in ClickHouse
- More stable signal than raw return direction (less noise)
- Connects directly to the options trading thesis

**Walk-forward training:**

```python
# Never train on data the model could have "seen"
folds = [
    ("2021-01-01", "2023-06-30", "2023-07-01", "2024-06-30"),
    ("2021-01-01", "2024-06-30", "2024-07-01", "2025-06-30"),
    ("2021-01-01", "2025-06-30", "2025-07-01", "2026-present"),
]
for train_start, train_end, val_start, val_end in folds:
    X_tr, y_tr = get_features(train_start, train_end)
    X_val, y_val = get_features(val_start, val_end)
    model.fit(X_tr, y_tr)
    evaluate(model, X_val, y_val)
```

**Retraining cadence:** Retrain monthly on a rolling 2-year window. ClickHouse makes the feature query fast enough that this takes minutes, not hours.

---

### Layer 3: Bayesian Online Changepoint Detection (future)

BOCPD runs forward-only, doesn't need retraining, and outputs a **run length distribution** — a probability over "how many days since the last regime change." This is complementary to the HMM:

- HMM tells you *which* regime you're in and the probability of switching.
- BOCPD tells you *when* the last change happened and how confident it is that a new change is occurring right now.

Run both in parallel for a richer signal.

---

## Full system architecture

```
ClickHouse (1-min equity, daily options, macro)
                    │
        ┌───────────┼───────────────┐
        ↓           ↓               ↓
   Pre-market   Daily options    Cross-asset
   features MV  feature view     feature view
   (NEW)        (existing)       (existing)
        └───────────┼───────────────┘
                    ↓
            PCA compression (8-10 dims)
                    │
          ┌─────────┴──────────┐
          ↓                    ↓
    Layer 1               Layer 2
    Threshold             HMM (GMMHMM)
    Rules                 State probs
    (fires alerts)        + transition alert
          └─────────┬──────────┘
                    ↓
             Layer 2.5
             LightGBM Signal Model
             (trained on vol expansion labels)
             P(vol expansion), P(directional)
                    │
          ┌─────────┴──────────┐
          ↓                    ↓
    Layer 3                 Argus
    BOCPD                   Dashboard
    Run length              Signals
```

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
| `threshold_flags` | string[] | Which Layer 1 rules fired |
| **`p_vol_expansion_3d`** | **float** | **P(realized vol expands >30% over 3 days) — from Layer 2.5** |
| **`p_vol_expansion_5d`** | **float** | **P(realized vol expands >30% over 5 days) — from Layer 2.5** |
| **`directional_score`** | **float [-1, 1]** | **Signed directional conviction — from Layer 2.5** |
| **`signal_conviction`** | **float [0, 1]** | **Overall model agreement across layers** |

---

## Validation strategy

With 5 years of data, proper out-of-sample testing matters.

**Walk-forward validation:**
1. Train HMM on 2021-01-01 → 2023-06-30 (~625 obs)
2. Run inference on 2023-07-01 → 2024-06-30 (~250 obs)
3. Retrain on 2021-01-01 → 2024-06-30 (~875 obs)
4. Run inference on 2024-07-01 → present

**What to measure for the HMM (Layer 2):**
- Do the learned states map to interpretable regimes? (Inspect GMM emission means.)
- Do state transitions lead price moves or lag them? (Cross-correlation of P(risk-off) vs SPY returns at lag -1, -2, -3 days.)
- Does the transition alert fire *before* vol events? (Overlay on realized vol spikes.)
- Regime persistence: states should last 5–30 days on average, not flip daily.

**What to measure for the signal model (Layer 2.5):**
- AUC-ROC on vol expansion label across walk-forward folds (target: >0.60)
- Precision/recall at various P(vol expansion) thresholds
- Feature importance — do HMM outputs rank highly? (Validates the stacking architecture.)
- Does signal conviction correlate with actual P&L of vol trades in backtest?

---

## Integration into Argus

The regime detector outputs become a new data domain in the app:

- **Dashboard widget:** Current regime badge + state probability bar + days-in-regime counter + vol expansion probability gauge (NEW)
- **Overlay on price charts:** Background shading by regime (color per state) on the Ticker page candlestick chart
- **Options page enrichment:** Regime context next to the IV gauge — "IV is in the 85th percentile, model assigns 68% probability to risk-off regime, and 72% probability of vol expansion over the next 5 days" (NEW)
- **Transition alerts:** Toast or sidebar notification when P(switch) exceeds threshold
- **Signal log:** Historical table of Layer 2.5 outputs vs. realized outcomes for ongoing model monitoring (NEW)

---

## Backfill summary

| What | Tickers | Period | Pipeline | Priority |
|---|---|---|---|---|
| Options surfaces | SPY | 2021–present | ThetaData | **Run now** |
| Options surfaces | QQQ | extend to 2021 | ThetaData | **Run now** |
| Options surfaces | IWM | 2021–present | ThetaData | **Run now** |
| Daily OHLCV | GLD, TLT, DBC, UUP, HYG | 2021–present | Schwab | Trivial — run today |
| Pre-market MV | SPY, QQQ, IWM | From existing 1-min | ClickHouse MV | **Add now — cheap** |
| 0DTE data | SPY | 2022–present | ThetaData | **High — date-masked feature** |
| Macro | Already in ClickHouse | Already done | — | — |
| Options surfaces | NVDA | Past 1Y | Already done | Keep as-is |

---

## Build order

1. Add pre-market materialized view to ClickHouse (30 min)
2. Backfill 0DTE SPY data from ThetaData (date-masked from 2022)
3. Build Layer 1 threshold detector — validates features immediately, no ML needed
4. Fit HMM with GMMHMM emissions, inspect state means, validate interpretability
5. Train LightGBM signal model (Layer 2.5) using HMM outputs + raw features
6. Walk-forward validate both layers
7. Add BOCPD in parallel
8. Integrate all outputs into Argus dashboard