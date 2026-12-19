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
 *
 * One deliberate difference from the pre-change capture (retire-unconsumed-auth-api,
 * design D3): the create REST DTO belongs to the `rest` layer, so a plain `create`
 * no longer emits it. The stored expectation was amended for exactly that file, its
 * two barrel exports and its lock entry; every other stored file is the original.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { excludedCreateFixtures } from '../../helpers/excluded-create-fixtures.ts';
import { emitModule, type EmittedFiles } from '../../helpers/module-emission.ts';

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

const FULLY_QUALIFIED_CREATE = [{ layers: ['api', 'app', 'ui'] as ('api' | 'app' | 'ui')[], operation: 'create' }];

describe("excludedOperations: ['create'] — emission equals the stored pre-change baseline", () => {
  const qualifiedFixtures = excludedCreateFixtures(FULLY_QUALIFIED_CREATE);

  for (const [fixtureName, schema] of Object.entries(excludedCreateFixtures(['create']))) {
    describe(fixtureName, () => {
      let emitted: EmittedFiles;
      let emittedQualified: EmittedFiles;
      let baseline: EmittedFiles;

      before(async () => {
        emitted = await emitModule(schema);
        emittedQualified = await emitModule(qualifiedFixtures[fixtureName]);
        baseline = readBaseline(fixtureName);
      });

      it('writes exactly the stored file set', () => {
        expect(Object.keys(emitted)).to.deep.equal(Object.keys(baseline));
      });

      it('no longer emits the create REST DTO', () => {
        expect(Object.keys(emitted).filter((filePath) => /-create-baseline-(dialog|view)\.dto\.ts$/.test(filePath))).to.deep.equal([]);
      });

      it('writes every file with the stored content', () => {
        for (const [filePath, content] of Object.entries(baseline)) {
          expect(emitted[filePath], filePath).to.equal(content);
        }
      });

      it('the fully qualified form { operation: create, layers: [api, app, ui] } emits the same file set', () => {
        expect(Object.keys(emittedQualified)).to.deep.equal(Object.keys(emitted));
      });

      it('the fully qualified form emits every file with the same content as the plain string', () => {
        for (const [filePath, content] of Object.entries(emitted)) {
          expect(emittedQualified[filePath], filePath).to.equal(content);
        }
      });
    });
  }
});
