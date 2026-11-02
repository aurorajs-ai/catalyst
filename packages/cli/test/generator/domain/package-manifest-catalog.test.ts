/**
 * The hand-written manifests of the source monorepo (`cliter/packages/`) against the `catalyst add`
 * catalog: a missing or extra manifest fails here, and so does one that breaks the manifest contract.
 */

import { expect } from 'chai';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { PACKAGES } from '../../../src/generator/domain/config.js';
import { loadPackageManifests } from '../../../src/generator/domain/package-manifest-loader.js';

const MANIFESTS_DIRECTORY = fileURLToPath(
  new URL('../../../../../cliter/packages', import.meta.url),
);

function scaffoldDependencies(half: 'backend' | 'frontend'): Set<string> {
  const file = fileURLToPath(
    new URL(
      `../../../src/templates/${half}/application/package.json`,
      import.meta.url,
    ),
  );
  const { dependencies, devDependencies } = JSON.parse(
    readFileSync(file, 'utf8'),
  ) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };

  return new Set([
    ...Object.keys(dependencies ?? {}),
    ...Object.keys(devDependencies ?? {}),
  ]);
}

describe('cliter/packages manifests', () => {
  it('validate as one set', () => {
    expect(() => loadPackageManifests(MANIFESTS_DIRECTORY)).to.not.throw();
  });

  it('name exactly the packages of the PACKAGES catalog', () => {
    const names = loadPackageManifests(MANIFESTS_DIRECTORY).map(
      (manifest) => manifest.name,
    );

    expect(names).to.have.members(PACKAGES.map((entry) => entry.packageFolder));
    expect(names).to.have.lengthOf(PACKAGES.length);
  });

  it('install the halves the catalog declares', () => {
    const manifests = loadPackageManifests(MANIFESTS_DIRECTORY);

    for (const entry of PACKAGES) {
      const manifest = manifests.find(
        (candidate) => candidate.name === entry.packageFolder,
      );

      if (!manifest) throw new Error(`no manifest for ${entry.packageFolder}`);

      expect(
        manifest.backend.paths.length > 0,
        `${entry.packageFolder} back`,
      ).to.equal(entry.halves.includes('back'));
      expect(
        manifest.frontend.paths.length > 0,
        `${entry.packageFolder} front`,
      ).to.equal(entry.halves.includes('front'));
    }
  });

  it('make identity a package of its own that requires tools', () => {
    const identity = loadPackageManifests(MANIFESTS_DIRECTORY).find(
      (manifest) => manifest.name === 'identity',
    );

    expect(identity?.requires).to.deep.equal(['tools']);
    expect(identity?.backend.paths)
      .to.include('src/@app/iam')
      .and.to.include('src/@app/o-auth');
    expect(identity?.backend.paths).to.not.include('src/@app/tools');
  });

  it('make hub a package that requires identity and ships its own bounded context only', () => {
    const hub = loadPackageManifests(MANIFESTS_DIRECTORY).find(
      (manifest) => manifest.name === 'hub',
    );

    expect(hub?.requires).to.deep.equal(['identity']);
    expect(hub?.backend.paths)
      .to.include('src/@app/hub')
      .and.to.include('src/@api/hub');
    expect(hub?.backend.paths).to.not.include('src/@app/iam');
    expect(hub?.frontend.paths).to.include('src/app/domains/admin/apps/hub');
  });

  it('declare only npm dependencies the scaffold does not already ship', () => {
    const shipped = {
      backend: scaffoldDependencies('backend'),
      frontend: scaffoldDependencies('frontend'),
    };
    const duplicated: string[] = [];

    for (const manifest of loadPackageManifests(MANIFESTS_DIRECTORY)) {
      for (const half of ['backend', 'frontend'] as const) {
        const declared = Object.keys(manifest[half].dependencies);

        for (const name of declared) {
          if (shipped[half].has(name))
            duplicated.push(`${manifest.name} ${half} ${name}`);
        }
      }
    }

    expect(duplicated).to.deep.equal([]);
  });
});
