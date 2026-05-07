/**
 * Channel allowlist parity test.
 *
 * Verifies that every entry in DATA_CHANNELS is present in the
 * preload.ts ALLOWED_CHANNELS array. This catches drift where a new
 * channel is added to ipc-handlers.ts but forgotten in preload.ts
 * (which would silently break the Electron path).
 *
 * Also verifies that DATA_CHANNELS and buildHandlers() have the same
 * number of keys (the `satisfies` check handles this at compile time,
 * but this test catches runtime surprises if the module is patched).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { DATA_CHANNELS, buildHandlers } from '@electron/ipc-handlers';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

describe('channel allowlist parity', () => {
  it('every DATA_CHANNELS entry is present in preload.ts ALLOWED_CHANNELS', () => {
    const preload = readFileSync(
      path.join(__dirname, '../../electron/preload.ts'),
      'utf8',
    );

    const missing: string[] = [];
    for (const ch of DATA_CHANNELS) {
      if (!preload.includes(`'${ch}'`)) {
        missing.push(ch);
      }
    }

    if (missing.length > 0) {
      throw new Error(
        `The following DATA_CHANNELS are missing from electron/preload.ts ALLOWED_CHANNELS:\n` +
        missing.map((ch) => `  - ${ch}`).join('\n') +
        `\n\nAdd them to the ALLOWED_CHANNELS array in electron/preload.ts.`,
      );
    }
  });

  it('buildHandlers() returns the same number of keys as DATA_CHANNELS', () => {
    // Use a minimal fake client — we only need to call buildHandlers, not invoke.
    const fakeClient = {} as Parameters<typeof buildHandlers>[0];
    const handlers = buildHandlers(fakeClient);
    const handlerKeys = Object.keys(handlers);
    expect(handlerKeys).toHaveLength(DATA_CHANNELS.length);
  });

  it('DATA_CHANNELS has no duplicates', () => {
    const seen = new Set<string>();
    const duplicates: string[] = [];
    for (const ch of DATA_CHANNELS) {
      if (seen.has(ch)) duplicates.push(ch);
      seen.add(ch);
    }
    expect(duplicates).toHaveLength(0);
  });
});
