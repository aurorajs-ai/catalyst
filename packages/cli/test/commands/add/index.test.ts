/**
 * `catalyst add [PACKAGE]` — command parsing. The install itself is covered by
 * `test/generator/handlers/add-package.test.ts`; here only what the command decides:
 * when to prompt, what the prompt lists, and what an unknown package does.
 */

import { Config } from '@oclif/core';
import { runCommand } from '@oclif/test';
import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { PackageDefinition } from '../../../src/generator/domain/config.js';

import Add from '../../../src/commands/add/index.js';
import { PACKAGES } from '../../../src/generator/domain/config.js';
import { getBaseTemplatesDir } from '../../../src/generator/engine/template-engine.js';

/** Records every prompt the command opens, and answers with `tools`. */
class SpyAdd extends Add {
  public prompts: PackageDefinition[][] = [];

  protected override async selectPackageDefinition(
    packages: readonly PackageDefinition[],
  ): Promise<PackageDefinition> {
    this.prompts.push([...packages]);
    return packages.find((p) => p.packageFolder === 'tools')!;
  }
}

describe('add', () => {
  let tempDir: string;
  let originalCwd: string;

  beforeEach(() => {
    originalCwd = process.cwd();
    tempDir = fs.mkdtempSync(join(tmpdir(), 'catalyst-add-cmd-'));
    fs.mkdirSync(join(tempDir, 'backend', 'src'), { recursive: true });
    fs.mkdirSync(join(tempDir, 'frontend', 'src'), { recursive: true });
    fs.writeFileSync(join(tempDir, 'frontend', 'tsconfig.json'), '{}', 'utf8');
    // The install ends with `pnpm br:generate` at the monorepo root; a no-op stands in for it here.
    fs.writeFileSync(
      join(tempDir, 'package.json'),
      JSON.stringify({
        name: 'add-command-fixture',
        scripts: {
          'br:generate': 'node -e "require(\'node:fs\').writeFileSync(\'br-generate.marker\', \'ran\')"',
        },
      }),
      'utf8',
    );
    process.chdir(tempDir);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  async function buildCommand(argv: string[]): Promise<SpyAdd> {
    const config = await Config.load(process.env.OCLIF_TEST_ROOT ?? originalCwd);
    return new SpyAdd(argv, config);
  }

  it('takes a package positional and no scope argument', () => {
    expect(Add.args).to.have.property('package');
    expect(Add.args).to.not.have.property('scope');
    expect(Add.args.package.required).to.not.equal(true);
  });

  it('installs a positional package without opening a prompt', async () => {
    const command = await buildCommand(['tools']);

    await command.run();

    expect(command.prompts, 'no prompt when the package is given').to.have.length(0);
    expect(fs.existsSync(join(tempDir, 'backend', 'src', '@api', 'tools', 'tools.module.ts'))).to
      .be.true;
    expect(
      fs.existsSync(
        join(tempDir, 'frontend', 'src', 'app', 'domains', 'admin', 'apps', 'tools', 'tools.routes.ts'),
      ),
    ).to.be.true;
  });

  it('installs the identity business rules and regenerates the index at the project root', async () => {
    const command = await buildCommand(['identity']);

    await command.run();

    for (const bc of ['iam', 'o-auth', 'tools']) {
      const sidecar = join(getBaseTemplatesDir(), 'backend', 'business-rules', bc);
      const expected = fs.readdirSync(sidecar).sort();

      expect(expected.length, `the ${bc} sidecar must hold rule files`).to.be.greaterThan(0);
      expect(fs.readdirSync(join(tempDir, 'cliter', bc, 'business-rules')).sort(), bc).to.deep.equal(
        expected,
      );
    }

    expect(
      fs.existsSync(join(tempDir, 'br-generate.marker')),
      'br:generate must run with the project root as its working directory',
    ).to.be.true;
  });

  it('prompts once, from the single catalog, when no package is given', async () => {
    const command = await buildCommand([]);

    await command.run();

    expect(command.prompts).to.have.length(1);
    expect(command.prompts[0].map((p) => p.packageFolder)).to.deep.equal(
      PACKAGES.map((p) => p.packageFolder),
    );
    expect(fs.existsSync(join(tempDir, 'backend', 'src', '@api', 'tools', 'tools.module.ts'))).to
      .be.true;
  });

  for (const unknown of ['back', 'front', 'nope']) {
    it(`fails "add ${unknown}" naming the valid packages, before copying anything`, async () => {
      const { error } = await runCommand(['add', unknown]);

      expect(error, `"${unknown}" must be rejected`).to.exist;
      for (const p of PACKAGES) {
        expect(error!.message).to.include(p.packageFolder);
      }

      expect(fs.readdirSync(join(tempDir, 'backend', 'src'))).to.deep.equal([]);
      expect(fs.readdirSync(join(tempDir, 'frontend', 'src'))).to.deep.equal([]);
    });
  }
});
