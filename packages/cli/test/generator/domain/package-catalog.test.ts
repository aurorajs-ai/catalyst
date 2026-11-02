/**
 * Pins the single package catalog (`PACKAGES`) that `catalyst add <package>` installs from:
 * thirteen entries, each declaring its halves explicitly. The CLI never probes a template
 * directory to decide whether a half exists, so a wrong table here installs the wrong halves.
 */

import { expect } from 'chai';

import * as config from '../../../src/generator/domain/config.js';
import { PACKAGES } from '../../../src/generator/domain/config.js';

describe('PACKAGES catalog', () => {
  it('holds exactly the thirteen packages of the spec, with their members and halves', () => {
    const table = PACKAGES.map((p) => ({
      halves: p.halves,
      members: p.members,
      packageFolder: p.packageFolder,
      templateTrees: p.templateTrees,
    }));

    expect(table).to.deep.equal([
      { halves: ['back'], members: undefined, packageFolder: 'authorization-code', templateTrees: undefined },
      { halves: ['back', 'front'], members: undefined, packageFolder: 'automation', templateTrees: undefined },
      { halves: ['back', 'front'], members: undefined, packageFolder: 'business-partner-portal', templateTrees: undefined },
      { halves: ['back', 'front'], members: undefined, packageFolder: 'common', templateTrees: undefined },
      { halves: ['back', 'front'], members: undefined, packageFolder: 'dashboard', templateTrees: undefined },
      { halves: ['back', 'front'], members: undefined, packageFolder: 'fiscal', templateTrees: undefined },
      {
        halves: ['back', 'front'],
        members: ['iam', 'o-auth', 'tools'],
        packageFolder: 'identity',
        templateTrees: ['tools', 'identity'],
      },
      { halves: ['back', 'front'], members: undefined, packageFolder: 'production-planning', templateTrees: undefined },
      { halves: ['back', 'front'], members: undefined, packageFolder: 'queue-manager', templateTrees: undefined },
      { halves: ['back', 'front'], members: undefined, packageFolder: 'reporting', templateTrees: undefined },
      { halves: ['back', 'front'], members: undefined, packageFolder: 'sap-integration', templateTrees: undefined },
      { halves: ['back'], members: undefined, packageFolder: 'storage-account', templateTrees: undefined },
      { halves: ['back', 'front'], members: undefined, packageFolder: 'tools', templateTrees: undefined },
    ]);
  });

  it('reads one identity tree beside the tools tree, never a tree per bounded context', () => {
    const entry = PACKAGES.find((p) => p.packageFolder === 'identity')!;
    expect(entry.templateTrees).to.not.include.members(['iam', 'o-auth']);
    expect(entry.templateTrees).to.include('identity');
  });

  it('is not a meta-package: none of the supplier-portal packages declares members', () => {
    const supplierPortal = [
      'common',
      'storage-account',
      'fiscal',
      'automation',
      'sap-integration',
      'business-partner-portal',
    ];

    for (const folder of supplierPortal) {
      const entry = PACKAGES.find((p) => p.packageFolder === folder);
      expect(entry, `${folder} is in the catalog`).to.not.equal(undefined);
      expect(entry!.members, `${folder}.members`).to.equal(undefined);
    }
  });

  it('declares a non-empty halves list on every entry', () => {
    for (const p of PACKAGES) {
      expect(p.halves, `${p.packageFolder}.halves`).to.be.an('array').that.is.not.empty;
    }
  });

  it('offers no standalone iam or o-auth entry', () => {
    const standalone = PACKAGES.filter((p) => ['iam', 'o-auth'].includes(p.packageFolder));
    expect(standalone).to.have.length(0);
  });

  it('no longer exports the two split catalogs', () => {
    expect(config).to.not.have.property('BACK_PACKAGES');
    expect(config).to.not.have.property('FRONT_PACKAGES');
  });
});
