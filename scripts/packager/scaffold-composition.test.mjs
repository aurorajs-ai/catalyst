/**
 * The scaffold's composition files are the generators' empty-set output (D2): the packager asks
 * the CLI generator for them instead of pruning the monorepo's hand-written files, so the committed
 * mirror must equal `generate*Composition([])` byte for byte and carry the generated header.
 *
 * Runner: `pnpm test:packager`.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

import * as frontendApplication from './frontend/application.mjs';
import { loadScaffoldComposition } from './lib/scaffold-composition.mjs';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const TEMPLATES = path.join(REPO_ROOT, 'packages', 'cli', 'src', 'templates');
const GENERATED_HEADER = '@aurora-catalyst-generated';

const composition = await loadScaffoldComposition();

describe('the scaffold composition files', () => {
  for (const stack of ['backend', 'frontend']) {
    for (const [relative, expected] of Object.entries(composition[stack])) {
      it(`${stack}/${relative} is the generator's empty-set output`, () => {
        const mirrored = fs.readFileSync(
          path.join(TEMPLATES, stack, 'application', relative),
          'utf8',
        );
        assert.equal(mirrored, expected);
        assert.ok(mirrored.includes(GENERATED_HEADER));
      });
    }
  }

  it('covers every path the generators emit', () => {
    assert.ok(Object.keys(composition.backend).includes('src/app.module.ts'));
    assert.ok(Object.keys(composition.backend).includes('src/@bridges/providers/index.ts'));
    assert.ok(Object.keys(composition.frontend).includes('src/app/domains/admin/routes.ts'));
    assert.ok(Object.keys(composition.frontend).includes('src/app/aurora-port.providers.ts'));
  });
});

describe('the cleanup steps the generators replace', () => {
  it('the frontend publisher no longer exports the port-providers cleanup', () => {
    assert.equal(frontendApplication.applyAuroraPortProvidersClean, undefined);
  });

  it('neither publisher source names a replaced cleanup step', () => {
    const replaced = [
      'cleanAppRoutes',
      'cleanAdminNavigation',
      'cleanAuroraPortProviders',
      'cleanAuroraWidgetProviders',
      'stubBullmqConfig',
      'SCAFFOLD_AUTHENTICATION_COMPOSITION',
    ];
    for (const file of ['frontend/application.mjs', 'backend/application.mjs']) {
      const source = fs.readFileSync(path.join(import.meta.dirname, file), 'utf8');
      for (const name of replaced) assert.ok(!source.includes(name), `${file} still names ${name}`);
    }
  });
});
