import { randomBytes, createCipheriv, createDecipheriv, scryptSync } from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_BYTES = 12;

export interface TokenCipher {
  encrypt(plaintext: string): string;
  decrypt(payload: string): string;
}

/**
 * GitHub access tokens are encrypted at rest with AES-256-GCM. The key is derived from
 * TOKEN_ENCRYPTION_KEY (or SESSION_SECRET) with scrypt, and never leaves the server.
 */
export function createTokenCipher(secret: string): TokenCipher {
  if (!secret || secret.length < 16) {
    throw new Error('Token encryption requires a secret of at least 16 characters.');
  }
  const key = scryptSync(secret, 'profileforge-token-v1', 32);

  return {
    encrypt(plaintext: string): string {
      const iv = randomBytes(IV_BYTES);
      const cipher = createCipheriv(ALGORITHM, key, iv);
      const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
      const tag = cipher.getAuthTag();
      return [
        'v1',
        iv.toString('base64url'),
        tag.toString('base64url'),
        encrypted.toString('base64url'),
      ].join('.');
    },
    decrypt(payload: string): string {
      const parts = payload.split('.');
      if (parts.length !== 4 || parts[0] !== 'v1') {
        throw new Error('Stored GitHub token is malformed.');
      }
      const iv = Buffer.from(parts[1] ?? '', 'base64url');
      const tag = Buffer.from(parts[2] ?? '', 'base64url');
      const encrypted = Buffer.from(parts[3] ?? '', 'base64url');
      const decipher = createDecipheriv(ALGORITHM, key, iv);
      decipher.setAuthTag(tag);
      const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
      return decrypted.toString('utf8');
    },
  };
}
