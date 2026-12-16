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
    /**
     * Generates an RSA pair, writes it to the environment's two files (private key `0600`) and returns
     * it. Never overwrites a file.
     */
    generate(): OauthKeys;
    /** The key files that do not exist (the private one, the public one, or both). */
    paths: string[];
  };
}

export type OauthSource = MissingOauthKeys | OauthKeys;

/**
 * Reads `<dir>/oauth-{private,public}.<environment>.key`; either file missing yields a `MissingOauthKeys`
 * and touches nothing. Environments may share `dir`, so the pair of another one, or one without a
 * suffix, is never used in its place: uploading it would replace the keys the environment holds.
 */
export function readOauthSource(dir: string, environment: string): OauthSource {
  const privPath = join(dir, `oauth-private.${environment}.key`);
  const pubPath = join(dir, `oauth-public.${environment}.key`);

  if (existsSync(privPath) && existsSync(pubPath)) {
    return { privateKey: readFileSync(privPath, 'utf8'), publicKey: readFileSync(pubPath, 'utf8') };
  }

  return {
    missing: {
      generate() {
        // A lone file would end up paired with a different key: refuse before generating anything.
        for (const path of [privPath, pubPath]) {
          if (existsSync(path)) throw new Error(`EEXIST: ${path} exists but its pair does not`);
        }

        const { privateKey, publicKey } = generateKeyPairSync('rsa', {
          modulusLength: 2048,
          privateKeyEncoding: { format: 'pem', type: 'pkcs1' },
          publicKeyEncoding: { format: 'pem', type: 'pkcs1' },
        });

        mkdirSync(dir, { recursive: true });
        // 'wx': an existing file (a lone key, a symlink) throws instead of being replaced. The private
        // key is born readable by its owner only.
        writeFileSync(privPath, privateKey, { flag: 'wx', mode: 0o600 });
        writeFileSync(pubPath, publicKey, { flag: 'wx' });

        return { privateKey, publicKey };
      },
      paths: [privPath, pubPath].filter((path) => !existsSync(path)),
    },
  };
}
