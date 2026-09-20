import * as fs from 'node:fs';
import * as path from 'node:path';

const VERSION_SENTINEL = '0.0.0';

/**
 * Reads the `version` field from a `package.json` file at the given path.
 * Returns the sentinel `'0.0.0'` on any failure (file not found, invalid JSON,
 * missing version field) so the application never crashes at boot due to a
 * missing or unreadable package file.
 *
 * Exported as a named function so it can be unit-tested in isolation with a
 * fake package.json path.
 */
export function readAppVersion(packageJsonPath: string): string {
  try {
    const raw = fs.readFileSync(packageJsonPath, 'utf-8');
    const parsed: unknown = JSON.parse(raw);

    if (typeof parsed !== 'object' || parsed === null) {
      return VERSION_SENTINEL;
    }

    const pkg = parsed as Record<string, unknown>;

    // Guard: only serve the version when this is actually the aurora-back package.
    // Without this check, a last-resort cwd candidate pointing to an unrelated
    // package.json (e.g. the monorepo root "aurora-catalyst") would silently
    // become the reported backend version.
    if (pkg['name'] !== 'aurora-back') {
      return VERSION_SENTINEL;
    }

    if (typeof pkg['version'] === 'string') {
      return pkg['version'];
    }

    return VERSION_SENTINEL;
  } catch {
    return VERSION_SENTINEL;
  }
}

/**
 * Resolves the backend `package.json` path at runtime (not at build time).
 * Primary: `process.cwd()/package.json` — works correctly when the NestJS process
 *           is started from the `backend/` directory (the normal case).
 * Fallback: walks up from import.meta.dirname until a `package.json` with
 *           `name === 'aurora-back'` is found, capped at 6 levels to avoid an
 *           infinite loop.
 */
export function resolvePackageJsonPath(): string {
  const cwdCandidate = path.join(process.cwd(), 'package.json');

  try {
    const raw = fs.readFileSync(cwdCandidate, 'utf-8');
    const parsed: unknown = JSON.parse(raw);

    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'name' in parsed &&
      (parsed as Record<string, unknown>)['name'] === 'aurora-back'
    ) {
      return cwdCandidate;
    }
  } catch {
    // cwd candidate unreadable — fall through to walk-up
  }

  // Walk up from this file's directory
  let dir = import.meta.dirname;
  for (let depth = 0; depth < 6; depth++) {
    const candidate = path.join(dir, 'package.json');
    try {
      const raw = fs.readFileSync(candidate, 'utf-8');
      const parsed: unknown = JSON.parse(raw);

      if (
        typeof parsed === 'object' &&
        parsed !== null &&
        'name' in parsed &&
        (parsed as Record<string, unknown>)['name'] === 'aurora-back'
      ) {
        return candidate;
      }
    } catch {
      // not here — continue
    }
    const parent = path.dirname(dir);
    if (parent === dir) break; // filesystem root
    dir = parent;
  }

  // Last resort: return cwd candidate. readAppVersion validates name === 'aurora-back'
  // and returns the sentinel if the file is missing, unreadable, or belongs to a
  // different package — so no wrong version is served.
  return cwdCandidate;
}

/**
 * Injection token for the resolved backend version string.
 * Providers inject this as `@Inject(APP_VERSION) private readonly version: string`.
 */
export const APP_VERSION = 'APP_VERSION';

/**
 * NestJS factory provider. Reads the version ONCE at module init (not per request).
 */
export const appVersionProvider = {
  provide: APP_VERSION,
  useFactory: (): string => readAppVersion(resolvePackageJsonPath()),
};
