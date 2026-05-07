/**
 * Map a Together AI model family / id to a color from the chart palette.
 * Used for the quick-model-picker dot, popover list rows, etc. — turns the
 * model picker into a visual menu rather than a wall of monospace ids.
 */

const FAMILY_COLORS: Array<{ match: RegExp; color: string; label: string }> = [
  { match: /^qwen/i, color: '#a78bfa', label: 'Qwen' }, // chart-2 purple
  { match: /^llama|^meta-llama/i, color: '#fbbf24', label: 'Llama' }, // chart-4 amber
  { match: /^kimi|moonshot/i, color: '#38bdf8', label: 'Kimi' }, // chart-7 cyan
  { match: /^deepseek/i, color: '#fb923c', label: 'DeepSeek' }, // chart-6 orange
  { match: /^minimax/i, color: '#e879f9', label: 'MiniMax' }, // chart-8 pink
  { match: /^gpt-oss|^openai/i, color: '#34d399', label: 'GPT' }, // chart-3 emerald
  { match: /^glm|zai-org/i, color: '#5b8cff', label: 'GLM' }, // chart-1 blue (accent)
  { match: /^gemma|^google/i, color: '#f87171', label: 'Gemma' }, // chart-5 red
  { match: /^mistral/i, color: '#fbbf24', label: 'Mistral' }, // chart-4 amber
];

const FALLBACK = '#7b8194'; // text-muted

export function getModelColor(modelIdOrFamily: string): string {
  const haystack = modelIdOrFamily.toLowerCase();
  for (const entry of FAMILY_COLORS) {
    if (entry.match.test(haystack)) return entry.color;
  }
  return FALLBACK;
}
