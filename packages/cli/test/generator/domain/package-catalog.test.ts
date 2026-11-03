/**
 * Pins the package catalog (`PACKAGES`):
 * fourteen entries, each declaring its halves explicitly.
 */

import { expect } from 'chai';

import * as config from '../../../src/generator/domain/config.js';
import { PACKAGES } from '../../../src/generator/domain/config.js';

describe('PACKAGES catalog', () => {
  it('holds exactly the fourteen packages of the spec, with their halves', () => {
    const table = PACKAGES.map((p) => ({ halves: p.halves, packageFolder: p.packageFolder }));

    expect(table).to.deep.equal([
      { halves: ['back'], packageFolder: 'authorization-code' },
      { halves: ['back', 'front'], packageFolder: 'automation' },
      { halves: ['back', 'front'], packageFolder: 'business-partner-portal' },
      { halves: ['back', 'front'], packageFolder: 'common' },
      { halves: ['back', 'front'], packageFolder: 'dashboard' },
      { halves: ['back', 'front'], packageFolder: 'fiscal' },
      { halves: ['back', 'front'], packageFolder: 'hub' },
      { halves: ['back', 'front'], packageFolder: 'identity' },
      { halves: ['back', 'front'], packageFolder: 'production-planning' },
      { halves: ['back', 'front'], packageFolder: 'queue-manager' },
      { halves: ['back', 'front'], packageFolder: 'reporting' },
      { halves: ['back', 'front'], packageFolder: 'sap-integration' },
      { halves: ['back'], packageFolder: 'storage-account' },
      { halves: ['back', 'front'], packageFolder: 'tools' },
    ]);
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
