import { randomBytes, createCipheriv, createDecipheriv } from 'node:crypto';

const KEY_VERSION = 0x01; // single byte prefix for future rotation
const IV_LEN = 12;
const TAG_LEN = 16;

function getKey(): Buffer {
  const b64 = process.env['APP_ENCRYPTION_KEY'];
  if (!b64) throw new Error('APP_ENCRYPTION_KEY not set');
  const key = Buffer.from(b64, 'base64');
  if (key.length !== 32) throw new Error('APP_ENCRYPTION_KEY must be 32 bytes (base64)');
  return key;
}

export interface EncryptedBlob {
  ciphertext: Buffer; // includes 1-byte version prefix
  iv: Buffer;
  tag: Buffer;
}

export function encrypt(plaintext: string): EncryptedBlob {
  const iv = randomBytes(IV_LEN);
  const cipher = createCipheriv('aes-256-gcm', getKey(), iv);
  const ct = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  if (tag.length !== TAG_LEN) {
    throw new Error(`Expected ${TAG_LEN}-byte auth tag, got ${tag.length}`);
  }
  return {
    ciphertext: Buffer.concat([Buffer.from([KEY_VERSION]), ct]),
    iv,
    tag,
  };
}

export function decrypt(ciphertext: Buffer, iv: Buffer, tag: Buffer): string {
  if (ciphertext[0] !== KEY_VERSION) throw new Error('unknown ciphertext version');
  const decipher = createDecipheriv('aes-256-gcm', getKey(), iv);
  decipher.setAuthTag(tag);
  const pt = Buffer.concat([decipher.update(ciphertext.subarray(1)), decipher.final()]);
  return pt.toString('utf8');
}
