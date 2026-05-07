import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { randomBytes } from 'node:crypto';

// We'll import the module fresh each time we set env
describe('api/crypto', () => {
  const VALID_KEY = randomBytes(32).toString('base64');

  beforeEach(() => {
    process.env['APP_ENCRYPTION_KEY'] = VALID_KEY;
  });

  afterEach(() => {
    delete process.env['APP_ENCRYPTION_KEY'];
    vi.resetModules();
  });

  it('round-trips plaintext correctly', async () => {
    const { encrypt, decrypt } = await import('@api/crypto');
    const plaintext = 'sk-test-key-1234567890abcdef';
    const blob = encrypt(plaintext);
    const decrypted = decrypt(blob.ciphertext, blob.iv, blob.tag);
    expect(decrypted).toBe(plaintext);
  });

  it('round-trips empty string', async () => {
    const { encrypt, decrypt } = await import('@api/crypto');
    const blob = encrypt('');
    expect(decrypt(blob.ciphertext, blob.iv, blob.tag)).toBe('');
  });

  it('round-trips unicode / special chars', async () => {
    const { encrypt, decrypt } = await import('@api/crypto');
    const plaintext = '你好世界 — hello & <world>';
    const blob = encrypt(plaintext);
    expect(decrypt(blob.ciphertext, blob.iv, blob.tag)).toBe(plaintext);
  });

  it('tampered ciphertext fails authentication', async () => {
    const { encrypt, decrypt } = await import('@api/crypto');
    const blob = encrypt('sensitive');
    // Flip a byte in the ciphertext payload (skip the version byte)
    const tampered = Buffer.from(blob.ciphertext);
    tampered[1] = tampered[1]! ^ 0xff;
    expect(() => decrypt(tampered, blob.iv, blob.tag)).toThrow();
  });

  it('tampered IV fails authentication', async () => {
    const { encrypt, decrypt } = await import('@api/crypto');
    const blob = encrypt('sensitive');
    const tamperedIv = Buffer.from(blob.iv);
    tamperedIv[0] = tamperedIv[0]! ^ 0xff;
    expect(() => decrypt(blob.ciphertext, tamperedIv, blob.tag)).toThrow();
  });

  it('tampered tag fails authentication', async () => {
    const { encrypt, decrypt } = await import('@api/crypto');
    const blob = encrypt('sensitive');
    const tamperedTag = Buffer.from(blob.tag);
    tamperedTag[0] = tamperedTag[0]! ^ 0xff;
    expect(() => decrypt(blob.ciphertext, blob.iv, tamperedTag)).toThrow();
  });

  it('throws if APP_ENCRYPTION_KEY is missing', async () => {
    delete process.env['APP_ENCRYPTION_KEY'];
    const { encrypt } = await import('@api/crypto');
    expect(() => encrypt('test')).toThrow('APP_ENCRYPTION_KEY not set');
  });

  it('throws if APP_ENCRYPTION_KEY is wrong length', async () => {
    process.env['APP_ENCRYPTION_KEY'] = randomBytes(16).toString('base64'); // 16 bytes, not 32
    const { encrypt } = await import('@api/crypto');
    expect(() => encrypt('test')).toThrow('must be 32 bytes');
  });

  it('rejects unknown ciphertext version', async () => {
    const { encrypt, decrypt } = await import('@api/crypto');
    const blob = encrypt('test');
    // Overwrite version byte
    const badVersion = Buffer.from(blob.ciphertext);
    badVersion[0] = 0x99;
    expect(() => decrypt(badVersion, blob.iv, blob.tag)).toThrow('unknown ciphertext version');
  });

  it('each call produces a unique IV', async () => {
    const { encrypt } = await import('@api/crypto');
    const a = encrypt('same');
    const b = encrypt('same');
    expect(a.iv.toString('hex')).not.toBe(b.iv.toString('hex'));
  });
});
