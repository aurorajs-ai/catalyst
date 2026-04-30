/**
 * Formats generated code with the consumer project's Prettier so style and lockfile
 * hashes stay consistent. Loaded programmatically once, cached for the process lifetime.
 * Falls back gracefully when Prettier is missing or plugins crash.
 */

import { createRequire } from 'node:module';
import { join } from 'node:path';

interface PrettierInstance {
  format(source: string, options?: Record<string, unknown>): Promise<string>;
  resolveConfig(
    filepath: string,
    options?: Record<string, unknown>,
  ): Promise<Record<string, unknown> | null>;
}

interface CachedPrettier {
  config: Record<string, unknown>;
  instance: PrettierInstance;
  pluginsWork: boolean | null; // null = untested
}

let cached: CachedPrettier | null = null;
let loadFailed = false;

async function getPrettier(cwd: string): Promise<CachedPrettier | null> {
  if (loadFailed) return null;
  if (cached) return cached;

  try {
    const requireFromConsumer = createRequire(join(cwd, 'package.json'));
    const instance: PrettierInstance = requireFromConsumer('prettier');

    const config =
      (await instance.resolveConfig(join(cwd, 'index.ts'), {
        editorconfig: true,
      })) ?? {};

    cached = { config, instance, pluginsWork: null };
    return cached;
  } catch {
    loadFailed = true;
    return null;
  }
}

/**
 * Format code with the consumer project's Prettier.
 * 1. Tries with plugins from `.prettierrc`.
 * 2. If plugins crash on the first attempt, retries without them and remembers the decision.
 * 3. Returns the original code unchanged if Prettier is not installed.
 */
export async function formatCode(
  code: string,
  filepath: string,
  cwd: string = process.cwd(),
): Promise<string> {
  const p = await getPrettier(cwd);
  if (!p) return code;

  // Fast path — plugins-decision already cached
  if (p.pluginsWork === true) {
    return p.instance.format(code, { ...p.config, filepath });
  }

  if (p.pluginsWork === false) {
    const { plugins: _plugins, ...safeConfig } = p.config;
    return p.instance.format(code, { ...safeConfig, filepath });
  }

  try {
    const result = await p.instance.format(code, { ...p.config, filepath });
    p.pluginsWork = true;
    return result;
  } catch {
    // Plugins crashed — retry without them
    p.pluginsWork = false;
    try {
      const { plugins: _plugins, ...safeConfig } = p.config;
      return await p.instance.format(code, { ...safeConfig, filepath });
    } catch {
      return code;
    }
  }
}
