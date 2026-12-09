import { generateKeyPairSync } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export interface OAuthKeyPairPaths {
  privatePath: string;
  publicPath: string;
}

/**
 * Writes a fresh RSA 2048 key pair (pkcs1 PEM) as `oauth-private.key` and `oauth-public.key` in
 * `dir`, creating it. Shared by `catalyst keys` and `catalyst new`; only the owner reads the private
 * key.
 */
export function writeOAuthKeyPair(dir: string): OAuthKeyPairPaths {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    privateKeyEncoding: { format: 'pem', type: 'pkcs1' },
    publicKeyEncoding: { format: 'pem', type: 'pkcs1' },
  });

  mkdirSync(dir, { recursive: true });

  const privatePath = join(dir, 'oauth-private.key');
  const publicPath = join(dir, 'oauth-public.key');

  writeFileSync(privatePath, privateKey, { mode: 0o600 });
  writeFileSync(publicPath, publicKey);

  return { privatePath, publicPath };
}
