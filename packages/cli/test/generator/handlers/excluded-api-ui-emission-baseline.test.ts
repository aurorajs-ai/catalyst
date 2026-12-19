/**
 * Back-compat guard for the split of the `api` layer into `rest` and `graphql`
 * (retire-unconsumed-auth-api, design D1).
 *
 * A module that declares `layers: [api, ui]` for operations whose artifact set
 * did not change, plus plain strings for other operations whose artifact set
 * did not change, must emit byte for byte what it emitted before `api` became
 * the shorthand of `rest` plus `graphql`. The stored expectation under
 * `__fixtures__/excluded-api-ui-baseline/` was captured from the generator
 * BEFORE any change of that work. It covers the backend file set, the `@app`
 * and `@api` barrels, the SDL, and the frontend documents, configs, resolvers,
 * list component and routes patch, for a view-mode and a dialog-mode module.
 * Stored files carry a `.golden` suffix so the test tsconfig and the linters
 * do not treat them as source.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ExcludedOperationItem } from '../../helpers/excluded-create-fixtures.ts';

import { excludedCreateFixtures } from '../../helpers/excluded-create-fixtures.ts';
import { emitModule, type EmittedFiles } from '../../helpers/module-emission.ts';

const BASELINE_DIR = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '__fixtures__',
  'excluded-api-ui-baseline',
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

/** The captured declaration: `api` + `ui` on two operations, plain strings on seven more. */
const DECLARED: ExcludedOperationItem[] = [
  { layers: ['api', 'ui'], operation: 'createBatch' },
  { layers: ['api', 'ui'], operation: 'delete' },
  'count',
  'sum',
  'max',
  'min',
  'getRaw',
  'update',
  'upsert',
];

/** The same exclusion with every layer spelled out through the new vocabulary. */
const SPELLED_OUT: ExcludedOperationItem[] = [
  { layers: ['rest', 'graphql', 'ui'], operation: 'createBatch' },
  { layers: ['rest', 'graphql', 'ui'], operation: 'delete' },
  { layers: ['rest', 'graphql', 'app'], operation: 'count' },
  { layers: ['rest', 'graphql', 'app'], operation: 'sum' },
  { layers: ['rest', 'graphql', 'app'], operation: 'max' },
  { layers: ['rest', 'graphql', 'app'], operation: 'min' },
  { layers: ['rest', 'graphql', 'app'], operation: 'getRaw' },
  { layers: ['rest', 'graphql', 'app', 'ui'], operation: 'update' },
  { layers: ['rest', 'graphql', 'app'], operation: 'upsert' },
];

describe('excludedOperations: [api, ui] and plain strings — emission equals the stored pre-change baseline', () => {
  const spelledOutFixtures = excludedCreateFixtures(SPELLED_OUT);

  for (const [fixtureName, schema] of Object.entries(excludedCreateFixtures(DECLARED))) {
    describe(fixtureName, () => {
      let emitted: EmittedFiles;
      let emittedSpelledOut: EmittedFiles;
      let baseline: EmittedFiles;

      before(async () => {
        emitted = await emitModule(schema);
        emittedSpelledOut = await emitModule(spelledOutFixtures[fixtureName]);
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

      it('the spelled-out rest/graphql form emits the same file set', () => {
        expect(Object.keys(emittedSpelledOut)).to.deep.equal(Object.keys(emitted));
      });

      it('the spelled-out rest/graphql form emits every file with the same content', () => {
        for (const [filePath, content] of Object.entries(emitted)) {
          expect(emittedSpelledOut[filePath], filePath).to.equal(content);
        }
      });
    });
  }
});
