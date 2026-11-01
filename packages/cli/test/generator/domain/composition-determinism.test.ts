/**
 * Every composition file is a pure function of the package set: the same set rendered twice, or
 * presented in another order, yields byte-identical output. The 13 real manifests carry no
 * composition fields yet, so identity, tools and reporting get the declarations their installers
 * register today, overlaid in memory; the rest of the set exercises package.json and the ordering.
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

type Overlay = Record<string, Record<string, unknown>>;

const COMPOSITION_OVERLAY: Record<string, Overlay> = {
  dashboard: {
    backend: { aggregates: { dashboard: ['layout'] }, modules: ['dashboard'] },
    frontend: {
      navigation: { projects: ['dashboard'] },
      routes: ['dashboard'],
      widgets: ['dashboard'],
    },
  },
  identity: {
    backend: {
      aggregates: { iam: ['account', 'tenant'], 'o-auth': ['client'] },
      modules: ['iam', 'o-auth'],
    },
    frontend: {
      bindings: [
        {
          adapter: {
            from: './domains/admin/apps/iam/account/adapters',
            name: 'CurrentAccountIamAdapter',
          },
          token: { from: '@aurora/modules/authentication', name: 'CurrentAccountService' },
        },
      ],
      navigation: { navMain: ['iam', 'o-auth'] },
      routes: ['iam', 'o-auth'],
      widgets: ['iam', 'o-auth'],
    },
  },
  'queue-manager': {
    backend: { modules: ['queue-manager'] },
    frontend: { navigation: { navMain: ['queue-manager'] }, routes: ['queue-manager'] },
  },
  reporting: {
    backend: {
      aggregates: { reporting: ['report', { customFields: true, name: 'report-favorite' }] },
      modules: ['reporting'],
      relations: {
        reportingReportFavorite: {
          account: { from: 'accountId', one: 'iamAccount', to: 'id' },
        },
      },
    },
    frontend: {
      navigation: { projects: ['reporting'] },
      routes: ['reporting'],
      widgets: ['reporting'],
    },
  },
  tools: {
    backend: { modules: ['tools'] },
    frontend: { navigation: { navMain: ['tools'] }, routes: ['tools'] },
  },
};

function realSources(): PackageManifestSource[] {
  return readdirSync(MANIFESTS_DIRECTORY)
    .filter((entry) => entry.endsWith('.yaml'))
    .sort()
    .map((entry) => {
      const file = join(MANIFESTS_DIRECTORY, entry);
      const content = parse(readFileSync(file, 'utf8')) as Record<string, Record<string, unknown>>;
      const overlay = COMPOSITION_OVERLAY[String(content.name)] ?? {};

      return {
        content: {
          ...content,
          backend: { ...content.backend, ...overlay.backend },
          frontend: { ...content.frontend, ...overlay.frontend },
        },
        file,
      };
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
    expect(reference['src/app.module.ts']).to.include('OAuthModule').and.to.include('ReportingModule');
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
