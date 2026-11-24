/**
 * Ownership of a bounded context, read from the project lockfile and the manifests the CLI ships:
 * `catalyst generate` registers a package-owned bounded context nowhere and a project-owned one in
 * `project.composition.ts` (standardize-bc-packaging-and-install, D17).
 */

import { expect } from 'chai';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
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
      const owners = resolvePackageOwnedBoundedContexts(catalog, { cliVersion: '0.0.0', packages: [{ name: 'identity' }, { name: 'tools' }] });

      expect(owners.get('iam')?.name).to.equal('identity');
      expect(owners.get('o-auth')?.name).to.equal('identity');
      expect(owners.get('tools')?.name).to.equal('tools');
    });

    it('leaves the bounded contexts of a package that is not locked to the project', () => {
      const owners = resolvePackageOwnedBoundedContexts(catalog, { cliVersion: '0.0.0', packages: [{ name: 'tools' }] });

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
        packages: [{ name: 'frontend-only-pkg' }],
      });

      expect(owners.get('frontend-only')?.name).to.equal('frontend-only-pkg');
    });

    it('refuses a lockfile that locks a package this CLI does not ship', () => {
      expect(() =>
        resolvePackageOwnedBoundedContexts(catalog, { cliVersion: '0.0.0', packages: [{ name: 'nonexistent' }] }),
      ).to.throw(/"nonexistent".*Install a framework solution from its repository.*Leave a package the CLI no longer ships/s);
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
      writeProjectLockfile(project, { cliVersion: '0.0.0', packages: [{ name: 'identity' }, { name: 'tools' }] });

      expect(loadPackageOwnedBoundedContexts(project, TEMPLATES).get('iam')?.name).to.equal('identity');
    });

    describe('a framework solution that is not in the CLI templates', () => {
      const REPO_MANIFESTS = join(fileURLToPath(import.meta.url), '..', '..', '..', '..', '..', '..', 'blueprint', 'packages');
      const PORTAL = [
        'name: portal',
        'label: Portal',
        'kind: framework-solution',
        'repository: https://example.com/org/portal.repo',
        'requires: [identity]',
        'backend:',
        '  modules: [portal]',
        '  paths: [src/@app/portal]',
        '',
      ].join('\n');

      function writeProjectManifest(name: string, content: string): void {
        mkdirSync(join(project, 'blueprint', 'packages'), { recursive: true });
        writeFileSync(join(project, 'blueprint', 'packages', `${name}.yaml`), content);
      }

      it('resolves a source entry from the project blueprint/packages manifest, with no network access', () => {
        writeProjectManifest('portal', PORTAL);
        // The URL is unreachable: ownership must never try it.
        writeProjectLockfile(project, {
          cliVersion: '3.2.0',
          packages: [{ name: 'identity' }, { name: 'tools' }, { name: 'portal', source: 'file:///does/not/exist' }],
        });

        const owners = loadPackageOwnedBoundedContexts(project, TEMPLATES);

        expect(owners.get('portal')?.name).to.equal('portal');
        expect(owners.get('iam')?.name).to.equal('identity');
      });

      it('resolves business-partner-portal in the monorepo from its source manifest, locked by name', () => {
        mkdirSync(join(project, 'blueprint', 'packages'), { recursive: true });
        copyFileSync(
          join(REPO_MANIFESTS, 'business-partner-portal.yaml'),
          join(project, 'blueprint', 'packages', 'business-partner-portal.yaml'),
        );
        writeProjectLockfile(project, {
          cliVersion: '2.1.0',
          packages: [...catalog.map(({ name }) => ({ name })), { name: 'business-partner-portal' }],
        });

        const owners = loadPackageOwnedBoundedContexts(project, TEMPLATES);

        expect(owners.get('business-partner-portal')?.name).to.equal('business-partner-portal');
      });

      it('lets the CLI manifest win when the project directory carries the same name', () => {
        writeProjectManifest('tools', PORTAL.replace('name: portal', 'name: tools').replace('portal', 'impostor'));
        writeProjectLockfile(project, { cliVersion: '3.2.0', packages: [{ name: 'tools' }] });

        const tools = loadPackageOwnedBoundedContexts(project, TEMPLATES).get('tools');

        expect(tools?.label).to.equal(catalog.find(({ name }) => name === 'tools')?.label);
        expect(tools?.kind).to.equal('framework');
      });

      it('refuses, naming the package, when its manifest is neither shipped nor in blueprint/packages', () => {
        writeProjectLockfile(project, { cliVersion: '3.2.0', packages: [{ name: 'portal', source: 'file:///x' }] });

        expect(() => loadPackageOwnedBoundedContexts(project, TEMPLATES)).to.throw('"portal"');
      });
    });
  });
});
