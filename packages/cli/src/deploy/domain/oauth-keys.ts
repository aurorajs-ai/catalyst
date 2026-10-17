import { generateKeyPairSync } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export interface OauthKeys {
  /** `true` when the pair did not exist and was written to `dir`. */
  generated: boolean;
  privateKey: string;
  publicKey: string;
}

/**
 * Reads `<dir>/oauth-{private,public}.key`, generating an RSA pair there first
 * when either file is missing. Shared by the Plesk and Coolify providers.
 */
export function readOrGenerateOauthKeys(dir: string): OauthKeys {
  const privPath = join(dir, 'oauth-private.key');
  const pubPath = join(dir, 'oauth-public.key');
  let generated = false;

  if (!existsSync(privPath) || !existsSync(pubPath)) {
    const { privateKey, publicKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { format: 'pem', type: 'pkcs1' },
      publicKeyEncoding: { format: 'pem', type: 'pkcs1' },
    });

    mkdirSync(dir, { recursive: true });
    // The private key is born readable by its owner only.
    writeFileSync(privPath, privateKey, { mode: 0o600 });
    writeFileSync(pubPath, publicKey);
    generated = true;
  }

  return {
    generated,
    privateKey: readFileSync(privPath, 'utf8'),
    publicKey: readFileSync(pubPath, 'utf8'),
  };
}
