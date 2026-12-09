import { describe, expect, it } from 'vitest';
import {
  TOOLS_ASSISTANT_VAD_ASSET_FILES,
  TOOLS_ASSISTANT_VAD_ASSET_FOLDER,
} from './tools-assistant-voice-assets';

interface MinimalNodeFs {
  readFileSync(path: string, encoding: string): string;
  existsSync(path: string): boolean;
}

// Concatenated specifier: this browser-targeted bundle has no `@types/node` (see
// custom-field-catalog.service.spec.ts); it still resolves at runtime, where specs run in Node.
async function readNodeFs(): Promise<MinimalNodeFs> {
  const specifier = ['node', 'fs'].join(':');
  return (await import(specifier)) as unknown as MinimalNodeFs;
}

interface AssetEntry {
  glob?: string;
  input?: string;
  output?: string;
}

/** Names a glob such as `x.js` or `{a.js,b.wasm}` can match literally; wildcard globs match none. */
function literalNames(glob: string): string[] {
  const inner = glob.startsWith('{') && glob.endsWith('}') ? glob.slice(1, -1) : glob;
  return inner.split(',').filter((name) => !/[*?[\]]/.test(name));
}

describe('voice assistant VAD assets in angular.json', () => {
  it.each(TOOLS_ASSISTANT_VAD_ASSET_FILES)(
    'serves %s from a node_modules file that exists',
    async (file) => {
      const fs = await readNodeFs();
      // Relative to the Vitest process cwd (the `frontend/` project root, per `ng test`).
      const angular = JSON.parse(fs.readFileSync('angular.json', 'utf-8')) as {
        projects: Record<string, { architect: { build: { options: { assets: unknown[] } } } }>;
      };
      const assets = Object.values(angular.projects)[0].architect.build.options.assets;

      const sources = assets
        .filter((entry): entry is AssetEntry => typeof entry === 'object' && entry !== null)
        .filter(
          (entry) =>
            entry.output === TOOLS_ASSISTANT_VAD_ASSET_FOLDER &&
            entry.glob !== undefined &&
            literalNames(entry.glob).includes(file),
        );

      expect(sources).not.toHaveLength(0);
      expect(
        sources.some((entry) => fs.existsSync(`${entry.input}/${file}`)),
        `${file} must exist under one of: ${sources.map((entry) => entry.input).join(', ')}`,
      ).toBe(true);
    },
  );
});
