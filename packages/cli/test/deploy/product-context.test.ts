import { expect } from 'chai';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { getPipelineTemplatesDir } from '../../src/commands/pipeline/index.ts';
import {
  applicationName,
  databaseResourceNames,
  UPLOAD_VOLUMES,
} from '../../src/deploy/domain/coolify-desired-state.ts';
import { resolveBundleDir } from '../../src/deploy/domain/playbook-vars.ts';
import { findProductName, productNames } from './fixtures/product-context.ts';

describe('no product context in the Coolify artifacts', () => {
  it('names no bounded context of the monorepo backend, nor the monorepo, in the pipeline set or the Coolify resource names', () => {
    const names = productNames();
    const setDir = join(getPipelineTemplatesDir(), 'github', 'coolify');
    // Dotfiles included: the workflow lives under `.github/`.
    const files = (readdirSync(setDir, { recursive: true, withFileTypes: true }) as Array<{
      isFile(): boolean;
      name: string;
      parentPath: string;
    }>)
      .filter((entry) => entry.isFile())
      .map((entry) => join(entry.parentPath, entry.name));
    expect(files.length).to.be.greaterThan(4);

    const resourceNames = [
      ...(['backend', 'frontend'] as const).map((role) => applicationName('prod', role)),
      ...Object.values(databaseResourceNames('prod')),
      ...UPLOAD_VOLUMES.map((volume) => volume.name),
    ];

    const offenders = [
      ...files.map((file) => ({ found: findProductName(readFileSync(file, 'utf8'), names), where: file })),
      ...resourceNames.map((name) => ({ found: findProductName(name, names), where: `resource name ${name}` })),
    ].filter((entry) => entry.found !== undefined);

    expect(offenders).to.deep.equal([]);
  });

  it('names no bounded context of the monorepo backend, nor the monorepo, in the backup role, its script or the backup modules', () => {
    const names = productNames();
    const roleDir = join(resolveBundleDir(), 'roles', 'backup');
    const domainDir = join(process.cwd(), 'src', 'deploy', 'domain');
    const files = [
      ...(readdirSync(roleDir, { recursive: true, withFileTypes: true }) as Array<{
        isFile(): boolean;
        name: string;
        parentPath: string;
      }>)
        .filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name)),
      ...readdirSync(domainDir)
        .filter((file) => file.startsWith('backup-'))
        .map((file) => join(domainDir, file)),
    ];
    expect(files.length).to.be.greaterThan(8);

    const offenders = files
      .map((file) => ({ found: findProductName(readFileSync(file, 'utf8'), names), where: file }))
      .filter((entry) => entry.found !== undefined);

    expect(offenders).to.deep.equal([]);
  });

  it('would flag a bounded-context name (the check itself is not vacuous)', () => {
    const [first] = productNames();

    expect(findProductName(`deploys the ${first} module`)).to.equal(first);
    expect(findProductName('uses github')).to.equal(undefined);
  });
});
