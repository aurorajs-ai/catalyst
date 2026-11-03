/**
 * Ownership of a bounded context, read from the project lockfile and the manifests the CLI ships:
 * `catalyst generate` registers a package-owned bounded context nowhere and a project-owned one in
 * `project.composition.ts` (standardize-bc-packaging-and-install, D17).
 */

import { expect } from 'chai';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { PackageManifest } from '../../../src/generator/domain/package-manifest.js';

import {
  loadPackageOwnedBoundedContexts,
  resolvePackageOwnedBoundedContexts,
} from '../../../src/generator/domain/bounded-context-ownership.js';
import { loadTemplatePackageManifests } from '../../../src/generator/domain/package-manifest-loader.js';
import { writeProjectLockfile } from '../../../src/generator/domain/project-lockfile-io.js';
import { PROJECT_LOCKFILE_NOT_FOUND } from '../../../src/generator/domain/project-lockfile.js';

const TEMPLATES = join(fileURLToPath(import.meta.url), '..', '..', '..', '..', 'src', 'templates');

describe('bounded-context ownership', () => {
  const catalog = loadTemplatePackageManifests(TEMPLATES);

  describe('resolvePackageOwnedBoundedContexts', () => {
    it('maps every bounded context a locked package ships to that package', () => {
      const owners = resolvePackageOwnedBoundedContexts(catalog, { cliVersion: '0.0.0', packages: ['identity', 'tools'] });

      expect(owners.get('iam')?.name).to.equal('identity');
      expect(owners.get('o-auth')?.name).to.equal('identity');
      expect(owners.get('tools')?.name).to.equal('tools');
    });

    it('leaves the bounded contexts of a package that is not locked to the project', () => {
      const owners = resolvePackageOwnedBoundedContexts(catalog, { cliVersion: '0.0.0', packages: ['tools'] });

      expect(owners.has('iam')).to.equal(false);
      expect(owners.has('sales')).to.equal(false);
    });

    it('counts a bounded context a package ships only in its frontend half', () => {
      const [base] = catalog;
      const frontendOnly: PackageManifest = {
        ...base,
        backend: { ...base.backend, paths: [] },
        frontend: { ...base.frontend, paths: ['src/app/domains/admin/apps/frontend-only/index.ts'] },
        name: 'frontend-only-pkg',
        requires: [],
      };
      const owners = resolvePackageOwnedBoundedContexts([frontendOnly], {
        cliVersion: '0.0.0',
        packages: ['frontend-only-pkg'],
      });

      expect(owners.get('frontend-only')?.name).to.equal('frontend-only-pkg');
    });

    it('refuses a lockfile that locks a package this CLI does not ship', () => {
      expect(() =>
        resolvePackageOwnedBoundedContexts(catalog, { cliVersion: '0.0.0', packages: ['nonexistent'] }),
      ).to.throw('"nonexistent"');
    });
  });

  describe('loadPackageOwnedBoundedContexts', () => {
    let project: string;

    beforeEach(() => {
      project = mkdtempSync(join(tmpdir(), 'aurora-ownership-'));
    });

    afterEach(() => {
      rmSync(project, { force: true, recursive: true });
    });

    it('refuses a project without aurora.lock.yaml with the add/upgrade adoption message', () => {
      expect(() => loadPackageOwnedBoundedContexts(project, TEMPLATES)).to.throw(PROJECT_LOCKFILE_NOT_FOUND);
    });

    it('reads the locked packages from the project root', () => {
      writeProjectLockfile(project, { cliVersion: '0.0.0', packages: ['identity', 'tools'] });

      expect(loadPackageOwnedBoundedContexts(project, TEMPLATES).get('iam')?.name).to.equal('identity');
    });
  });
});
