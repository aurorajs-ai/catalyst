/**
 * Prettier integration for code generation.
 * Formats generated code using the consumer project's Prettier installation
 * and configuration, ensuring consistent style and correct lock file hashes.
 *
 * Strategy: load Prettier programmatically once, cache the instance and
 * resolved config, and reuse across all files. Falls back gracefully when
 * Prettier is not installed or plugins crash.
 */

import { createRequire } from 'node:module';
import { join } from 'node:path';

// ─── Cached state (lives for the process lifetime) ──────────────────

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

// ─── Public API ─────────────────────────────────────────────────────

/**
 * Format code using the consumer project's Prettier (loaded once).
 *
 * 1. Tries with plugins from .prettierrc (full formatting).
 * 2. If plugins crash on the first attempt, retries without them and
 *    remembers the decision for all subsequent files.
 * 3. Returns the original code if Prettier is not installed.
 */
export async function formatCode(
  code: string,
  filepath: string,
  cwd: string = process.cwd(),
): Promise<string> {
  const p = await getPrettier(cwd);
  if (!p) return code;

  // Fast path: we already know whether plugins work
  if (p.pluginsWork === true) {
    return p.instance.format(code, { ...p.config, filepath });
  }

  if (p.pluginsWork === false) {
    const { plugins: _plugins, ...safeConfig } = p.config;
    return p.instance.format(code, { ...safeConfig, filepath });
  }

  // First call: test with plugins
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
