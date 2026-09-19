/**
 * TDD tests for the `authBridgesProvidersBarrel` helper in package-helpers.ts
 *
 * Tests the barrel author for `@bridges/providers/index.ts`:
 * - All five bridge re-exports are present.
 * - Each uses `export * from './...'` syntax.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import * as os from 'node:os';
import { join } from 'node:path';

import { authBridgesProvidersBarrel } from '../../../src/generator/packages/package-helpers.js';

function createTmpDir(): string {
  return fs.mkdtempSync(join(os.tmpdir(), 'cli-barrel-test-'));
}

describe('package-helpers — authBridgesProvidersBarrel', () => {
  const EXPECTED_EXPORTS = [
    './account-loader.bridge.js',
    './credential-verifier.bridge.js',
    './iam-bounded-context-seeder.bridge.js',
    './iam-client-reader.bridge.js',
    './iam-permission-seeder.bridge.js',
  ];

  it('writes an index.ts that re-exports all five bridge consts', () => {
    const dir = createTmpDir();
    const providersDir = join(dir, 'src', '@bridges', 'providers');
    fs.mkdirSync(providersDir, { recursive: true });

    authBridgesProvidersBarrel(dir);

    const indexPath = join(providersDir, 'index.ts');
    expect(fs.existsSync(indexPath), 'index.ts must exist').to.be.true;

    const content = fs.readFileSync(indexPath, 'utf8');
    for (const exportPath of EXPECTED_EXPORTS) {
      expect(content, `must re-export from '${exportPath}'`).to.include(
        `export * from '${exportPath}'`,
      );
    }
  });

  it('overwrites existing index.ts idempotently (same content on re-run)', () => {
    const dir = createTmpDir();
    const providersDir = join(dir, 'src', '@bridges', 'providers');
    fs.mkdirSync(providersDir, { recursive: true });

    authBridgesProvidersBarrel(dir);
    const firstRun = fs.readFileSync(
      join(providersDir, 'index.ts'),
      'utf8',
    );

    authBridgesProvidersBarrel(dir);
    const secondRun = fs.readFileSync(
      join(providersDir, 'index.ts'),
      'utf8',
    );

    expect(firstRun).to.equal(secondRun);
  });
});
