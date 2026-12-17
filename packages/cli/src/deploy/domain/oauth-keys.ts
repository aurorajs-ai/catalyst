import { generateKeyPairSync } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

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

/** The two files of an environment's pair: `<backDir>/.keys/oauth-{private,public}.<environment>.key`. */
export function oauthKeyPaths(backDir: string, environment: string): { privatePath: string; publicPath: string } {
  const dir = join(backDir, '.keys');
  return {
    privatePath: join(dir, `oauth-private.${environment}.key`),
    publicPath: join(dir, `oauth-public.${environment}.key`),
  };
}

/**
 * Reads the pair of `oauthKeyPaths`; either file missing yields a `MissingOauthKeys` and touches
 * nothing. Environments may share `backDir`, so the pair of another one, one without a suffix, or one
 * outside `.keys`, is never used in its place: uploading it would replace the keys the environment holds.
 */
export function readOauthSource(backDir: string, environment: string): OauthSource {
  const { privatePath: privPath, publicPath: pubPath } = oauthKeyPaths(backDir, environment);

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

        mkdirSync(dirname(privPath), { recursive: true });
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
