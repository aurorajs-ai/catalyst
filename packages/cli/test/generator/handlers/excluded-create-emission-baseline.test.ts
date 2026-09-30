/**
 * Back-compat guard for `excludedOperations` (add-excluded-operation-layers,
 * design D3): a module that excludes `create` as a plain string must emit,
 * byte for byte, what it emitted before the layer-qualified form existed.
 *
 * The stored expectation under `__fixtures__/excluded-create-baseline/` was
 * captured from the generator BEFORE any change of that work. It covers the
 * backend file set, the `@app` / `@api` barrels, the SDL, and the frontend
 * documents, detail-config, resolvers, list component and routes patch, for a
 * view-mode module and a dialog-mode module. Stored files carry a `.golden`
 * suffix so the test tsconfig and the linters do not treat them as source.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { excludedCreateFixtures } from '../../helpers/excluded-create-fixtures.js';
import { type EmittedFiles, emitModule } from '../../helpers/module-emission.js';

const BASELINE_DIR = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '__fixtures__',
  'excluded-create-baseline',
);

const GOLDEN_SUFFIX = '.golden';

function readBaseline(fixtureName: string): EmittedFiles {
  const root = path.join(BASELINE_DIR, fixtureName);
  const stored: EmittedFiles = {};

  const walk = (current: string): void => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const absolute = path.join(current, entry.name);
      if (entry.isDirectory()) {
        walk(absolute);
      } else {
        const relative = path.relative(root, absolute).split(path.sep).join('/');
        stored[relative.slice(0, -GOLDEN_SUFFIX.length)] = fs.readFileSync(absolute, 'utf8');
      }
    }
  };
  walk(root);

  return Object.fromEntries(Object.entries(stored).sort(([a], [b]) => a.localeCompare(b)));
}

describe("excludedOperations: ['create'] — emission equals the stored pre-change baseline", () => {
  for (const [fixtureName, schema] of Object.entries(excludedCreateFixtures(['create']))) {
    describe(fixtureName, () => {
      let emitted: EmittedFiles;
      let baseline: EmittedFiles;

      before(async () => {
        emitted = await emitModule(schema);
        baseline = readBaseline(fixtureName);
      });

      it('writes exactly the stored file set', () => {
        expect(Object.keys(emitted)).to.deep.equal(Object.keys(baseline));
      });

      it('writes every file with the stored content', () => {
        for (const [filePath, content] of Object.entries(baseline)) {
          expect(emitted[filePath], filePath).to.equal(content);
        }
      });
    });
  }
});
