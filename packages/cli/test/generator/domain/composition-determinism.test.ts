/**
 * Every composition file is a pure function of the package set: the same set rendered twice, or
 * presented in another order, yields byte-identical output. The manifests are the real ones, so
 * the packages that declare their composition (tools, identity, queue-manager, dashboard, reporting)
 * are exercised as shipped; the rest of the set exercises package.json and the ordering.
 */

import { expect } from 'chai';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

import { generateBackendComposition } from '../../../src/generator/domain/backend-composition.js';
import { generateFrontendComposition } from '../../../src/generator/domain/frontend-composition.js';
import { renderPackageJson } from '../../../src/generator/domain/package-json-composition.js';
import {
  type PackageManifest,
  type PackageManifestSource,
  parsePackageManifests,
} from '../../../src/generator/domain/package-manifest.js';

const MANIFESTS_DIRECTORY = fileURLToPath(
  new URL('../../../../../cliter/packages', import.meta.url),
);

function realSources(): PackageManifestSource[] {
  return readdirSync(MANIFESTS_DIRECTORY)
    .filter((entry) => entry.endsWith('.yaml'))
    .sort()
    .map((entry) => {
      const file = join(MANIFESTS_DIRECTORY, entry);

      return { content: parse(readFileSync(file, 'utf8')) as unknown, file };
    });
}

function scaffoldPackageJson(half: 'backend' | 'frontend'): string {
  return readFileSync(
    fileURLToPath(new URL(`../../../src/templates/${half}/application/package.json`, import.meta.url)),
    'utf8',
  );
}

/** Every composition file of the set as one path-keyed record. */
function renderEverything(manifests: PackageManifest[]): Record<string, string> {
  return {
    ...generateBackendComposition(manifests),
    ...generateFrontendComposition(manifests),
    'backend/package.json': renderPackageJson(scaffoldPackageJson('backend'), manifests, 'backend'),
    'frontend/package.json': renderPackageJson(scaffoldPackageJson('frontend'), manifests, 'frontend'),
  };
}

describe('composition determinism', () => {
  const sources = realSources();
  const manifests = parsePackageManifests(sources);
  const reference = renderEverything(manifests);

  it('renders the declared composition, so the comparison is not over empty files', () => {
    expect(reference['src/@bridges/bridges.module.ts']).to.include('OAuthModule');
    expect(reference['src/app.module.ts'])
      .to.include('ReportingModule')
      .and.to.include('QueueManagerModule')
      .and.to.include('DashboardModule')
      .and.to.include('ProductionPlanningModule');
    expect(reference['src/app/domains/admin/routes.ts']).to.include("path: 'o-auth'").and.to.include("path: 'dashboard'");
    expect(reference['src/app/aurora-port.providers.ts']).to.include('CurrentAccountIamAdapter');
    expect(Object.keys(reference)).to.have.lengthOf(12);
  });

  it('renders the same set twice byte for byte', () => {
    expect(renderEverything(parsePackageManifests(sources))).to.deep.equal(reference);
  });

  it('renders the same output whatever the order of the manifests', () => {
    const permutations = [
      [...manifests].reverse(),
      [...manifests.slice(5), ...manifests.slice(0, 5)],
      [...manifests].sort((a, b) => (a.name.length % 5) - (b.name.length % 5) || b.name.localeCompare(a.name)),
    ];

    for (const permutation of permutations)
      expect(renderEverything(permutation)).to.deep.equal(reference);
  });
});
