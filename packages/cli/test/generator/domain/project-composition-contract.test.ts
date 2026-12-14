/**
 * The generated composition files import `project*` names from the developer-owned
 * `project.composition.ts`. The scaffold ships that file (task 5.3), so every imported name must be
 * an export of the shipped file: a rename on either side fails here instead of at the first build.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { generateBackendComposition } from '../../../src/generator/domain/backend-composition.js';
import { generateFrontendComposition } from '../../../src/generator/domain/frontend-composition.js';

const TEMPLATES = join(
  fileURLToPath(import.meta.url),
  '..',
  '..',
  '..',
  '..',
  'src',
  'templates',
);

/** Names imported from any `project.composition` specifier across the generated files. */
function importedProjectNames(files: Record<string, string>): string[] {
  const names = new Set<string>();

  for (const content of Object.values(files)) {
    for (const match of content.matchAll(
      /import (?:type )?\{([^}]+)\} from '[^']*project\.composition(?:\.js)?';/g,
    )) {
      for (const name of match[1].split(',')) names.add(name.trim());
    }
  }

  return [...names].sort();
}

function exportedNames(path: string): string[] {
  return [...fs.readFileSync(path, 'utf8').matchAll(/^export const (\w+)/gm)]
    .map((match) => match[1])
    .sort();
}

describe('the scaffold project.composition.ts', () => {
  it('backend: exports every name the generated files import', () => {
    const imported = importedProjectNames(generateBackendComposition([]));

    expect(imported).to.deep.equal([
      'projectBridges',
      'projectDrizzleRelations',
      'projectDrizzleSchema',
      'projectFieldSchemas',
      'projectMcpModules',
      'projectModules',
    ]);
    expect(
      exportedNames(
        join(
          TEMPLATES,
          'backend',
          'application',
          'src',
          'project.composition.ts',
        ),
      ),
    ).to.deep.equal(imported);
  });

  it('frontend: exports every name the generated files import', () => {
    const imported = importedProjectNames(generateFrontendComposition([]));

    expect(imported).to.deep.equal([
      'projectNavigation',
      'projectNavigationIcons',
      'projectProviders',
      'projectRoutes',
      'projectWidgetProviders',
    ]);
    expect(
      exportedNames(
        join(
          TEMPLATES,
          'frontend',
          'application',
          'src',
          'app',
          'project.composition.ts',
        ),
      ),
    ).to.deep.equal(imported);
  });
});
