#!/usr/bin/env bash
# UserPromptSubmit: inject a concise skill-loader reminder into the turn.
# Port of .pi/extensions/skill-loader.ts (before_agent_start reminder).

cat <<'EOF'
## Skill Loader

Before editing any domain file, load the matching SKILL.md.
Skills are tracked automatically — once loaded, no further reminders fire for that skill this session.

Quick reference:
  Frontend/UI (.tsx, /pages/, /components/) → ui-design-system + typescript-best-practices
  TypeScript (.ts)                          → typescript-best-practices
  /commodities, /macro                      → macro-domain
  /options                                  → options-domain
  /ticker, ohlcv, market-data               → market-data-domain
  /financials, edgar                        → financials-domain
  argus-dataplat, /sdk/src/queries/         → dataplat
  /algo, feature-matrix                     → algo-pipeline
EOF
exit 0
