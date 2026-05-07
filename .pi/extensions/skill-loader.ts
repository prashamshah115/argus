import type { ExtensionAPI } from "@mariozechner/pi-coding-agent";
import { isToolCallEventType } from "@mariozechner/pi-coding-agent";

/**
 * Skill Loader Extension (v2)
 *
 * Smarter than v1: tracks which SKILL.md files have been read this session
 * and only warns before edits when the relevant skills for that file path
 * haven't been loaded yet. Silent once skills are loaded — no more per-edit spam.
 */

// ── Path → skill mapping ───────────────────────────────────────────────────────

interface SkillMapping {
  /** Domain-specific skills — warn if these are missing */
  primary: string[];
  /** Generic best-practice skills — mentioned in system prompt only, not warned */
  secondary: string[];
}

function inferNeededSkills(filePath: string): SkillMapping {
  const primary: string[] = [];
  const secondary: string[] = [];

  // Generic skills for any TypeScript/React file
  if (filePath.endsWith(".ts") || filePath.endsWith(".tsx")) {
    secondary.push("typescript-best-practices");
  }
  if (
    filePath.includes("/pages/") ||
    filePath.includes("/components/") ||
    filePath.endsWith(".tsx")
  ) {
    secondary.push("ui-design-system");
  }

  // Domain-specific (primary — warn if missing)
  if (filePath.includes("commodities") || filePath.includes("/macro")) {
    primary.push("macro-domain");
  }
  if (filePath.includes("/options") || filePath.includes("option-")) {
    primary.push("options-domain");
  }
  if (
    filePath.includes("/ticker") ||
    filePath.includes("ohlcv") ||
    filePath.includes("market-data")
  ) {
    primary.push("market-data-domain");
  }
  if (filePath.includes("/financials") || filePath.includes("edgar")) {
    primary.push("financials-domain");
  }
  if (
    filePath.includes("argus-dataplat") ||
    filePath.includes("/sdk/src/queries/")
  ) {
    primary.push("dataplat");
  }
  if (filePath.includes("/algo") || filePath.includes("feature-matrix")) {
    primary.push("algo-pipeline");
  }

  return {
    primary: [...new Set(primary)],
    secondary: [...new Set(secondary)],
  };
}

// ── Safe paths — never warn ────────────────────────────────────────────────────

const SAFE_PATH_PATTERNS = [
  /\.pi\/(hooks|settings|extensions)/,
  /\.claude\/(hooks|settings|projects)/,
  /tasks\//,
  /SKILL\.md$/,
  /CLAUDE\.md$/,
  /AGENTS\.md$/,
  /rules\//,
];

function isSafePath(filePath: string): boolean {
  return SAFE_PATH_PATTERNS.some((p) => p.test(filePath));
}

// ── Extension ──────────────────────────────────────────────────────────────────

export default function (pi: ExtensionAPI) {
  // Session-scoped set of loaded skill names — reset on each session_start
  let loadedSkills = new Set<string>();

  // Reset on new session
  pi.on("session_start", async (_event, _ctx) => {
    loadedSkills = new Set<string>();
  });

  // Track skill reads: any read of a path ending in SKILL.md inside a skills/ dir
  pi.on("tool_call", async (event, _ctx) => {
    if (!isToolCallEventType("read", event)) return;

    const path = event.input.path ?? "";
    const match = path.match(/\/skills\/([^/]+)\/SKILL\.md$/);
    if (match?.[1]) {
      loadedSkills.add(match[1]);
    }
  });

  // Before any edit/write: check if relevant skills are loaded
  pi.on("tool_call", async (event, _ctx) => {
    if (!isToolCallEventType("edit", event) && !isToolCallEventType("write", event)) return;

    const filePath = event.input.path ?? "";
    if (isSafePath(filePath)) return;

    const { primary } = inferNeededSkills(filePath);
    if (primary.length === 0) return; // No known domain skills for this path — skip

    const missing = primary.filter((s) => !loadedSkills.has(s));
    if (missing.length === 0) return; // All relevant skills already loaded — silent

    pi.sendMessage(
      {
        customType: "skill-loader",
        content: `SKILL-LOADER CHECK: editing '${filePath}' but the following skill(s) have not been loaded this session: ${missing.map((s) => `**${s}**`).join(", ")}. Read their SKILL.md files first, then come back to this edit.`,
        display: false,
      },
      { deliverAs: "steer" },
    );
  });

  // Lightweight system-prompt reminder (no change from v1, keeps agent aware)
  pi.on("before_agent_start", async (event, _ctx) => {
    const reminder = `
## Skill Loader

Before editing any domain file, load the matching SKILL.md.
Skills are tracked automatically — once loaded, no further reminders will fire for that skill this session.

Quick reference:
  Frontend/UI (.tsx, /pages/, /components/) → ui-design-system + typescript-best-practices
  TypeScript (.ts)                           → typescript-best-practices
  /commodities, /macro                       → macro-domain
  /options                                   → options-domain
  /ticker, ohlcv, market-data               → market-data-domain
  /financials, edgar                         → financials-domain
  argus-dataplat, /sdk/src/queries/         → dataplat
  /algo, feature-matrix                      → algo-pipeline`;

    return { systemPrompt: event.systemPrompt + reminder };
  });
}
