import { generateKeyPairSync } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export interface OauthKeys {
  privateKey: string;
  publicKey: string;
}

/**
 * The pair is not on the laptop. Nothing is generated or written until `generate()` is called:
 * persisting a fresh pair before knowing whether the environment already holds one would make the
 * next run upload it over the live keys, and every secret encrypted with them would stop decrypting.
 */
export interface MissingOauthKeys {
  missing: {
    /** Generates an RSA pair, writes it to `paths` (private key `0600`) and returns it. */
    generate(): OauthKeys;
    /** The private and the public key file that were expected. */
    paths: string[];
  };
}

export type OauthSource = MissingOauthKeys | OauthKeys;

/** Reads `<dir>/oauth-{private,public}.key`; either file missing yields a `MissingOauthKeys` and touches nothing. */
export function readOauthSource(dir: string): OauthSource {
  const privPath = join(dir, 'oauth-private.key');
  const pubPath = join(dir, 'oauth-public.key');

  if (existsSync(privPath) && existsSync(pubPath)) {
    return { privateKey: readFileSync(privPath, 'utf8'), publicKey: readFileSync(pubPath, 'utf8') };
  }

  return {
    missing: {
      generate() {
        const { privateKey, publicKey } = generateKeyPairSync('rsa', {
          modulusLength: 2048,
          privateKeyEncoding: { format: 'pem', type: 'pkcs1' },
          publicKeyEncoding: { format: 'pem', type: 'pkcs1' },
        });

        mkdirSync(dir, { recursive: true });
        // The private key is born readable by its owner only.
        writeFileSync(privPath, privateKey, { mode: 0o600 });
        writeFileSync(pubPath, publicKey);

        return { privateKey, publicKey };
      },
      paths: [privPath, pubPath],
    },
  };
}
