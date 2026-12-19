import { expect } from 'chai';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { loadPackageManifests } from '../../../src/generator/domain/package-manifest-loader.ts';

describe('loadPackageManifests', () => {
  let directory: string;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'package-manifests-'));
    mkdirSync(join(directory, 'ignored'));
  });

  afterEach(() => {
    rmSync(directory, { force: true, recursive: true });
  });

  it('loads every yaml file in name order and ignores other entries', () => {
    writeFileSync(
      join(directory, 'reporting.yaml'),
      'name: reporting\nlabel: Reporting\nkind: framework\nrequires: [tools]\n',
    );
    writeFileSync(
      join(directory, 'tools.yaml'),
      'name: tools\nlabel: Tools\nkind: framework\nbackend:\n  paths: [src/@app/tools]\n',
    );
    writeFileSync(join(directory, 'README.md'), '# not a manifest');

    const manifests = loadPackageManifests(directory);

    expect(manifests.map((m) => m.name)).to.deep.equal(['reporting', 'tools']);
    expect(manifests[1].backend.paths).to.deep.equal(['src/@app/tools']);
  });

  it('names the offending file when a manifest is invalid', () => {
    writeFileSync(
      join(directory, 'tools.yaml'),
      'name: tools\nlabel: Tools\nkind: framework\npostInstall: x\n',
    );

    expect(() => loadPackageManifests(directory)).to.throw(
      /tools\.yaml postInstall: unknown field/,
    );
  });
});
