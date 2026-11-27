/**
 * `catalyst add [PACKAGE]` — the command. The vendor-branch install itself is covered by
 * `test/generator/handlers/install-package.test.ts`; here only what the command decides: when to
 * prompt, what the prompt lists, what an unknown package or flag does, and what the real catalog
 * lands in a project created from the CLI's own scaffold.
 */

import { Config } from '@oclif/core';
import { runCommand } from '@oclif/test';
import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';

import type { PackageManifest } from '../../../src/generator/domain/package-manifest.js';
import type { PostMergeSteps } from '../../../src/generator/handlers/post-merge.handler.js';

import Add from '../../../src/commands/add/index.js';
import { loadTemplatePackageManifests } from '../../../src/generator/domain/package-manifest-loader.js';
import { readProjectLockfile } from '../../../src/generator/domain/project-lockfile-io.js';
import { getBaseTemplatesDir } from '../../../src/generator/engine/template-engine.js';
import {
  bootstrapScaffoldRepository,
  renderScaffold,
} from '../../../src/generator/handlers/monorepo.handler.js';
import {
  clearGitIdentityEnv,
  commitRepositoryTree,
  git,
  setGitIdentityEnv,
} from '../../generator/handlers/scaffold-fixtures.js';

/** Records every prompt the command opens, and answers with `tools`. */
class SpyAdd extends Add {
  public prompts: PackageManifest[][] = [];

  /** The real steps spawn pnpm install and the GraphQL codegen: not in a unit run. */
  protected override postMergeSteps(): PostMergeSteps {
    return {
      installDependencies() {},
      regenerateBusinessRulesIndex() {},
      regenerateGraphqlTypes() {},
    };
  }

  protected override async selectPackage(
    catalog: readonly PackageManifest[],
  ): Promise<string> {
    this.prompts.push([...catalog]);
    return 'tools';
  }
}

describe('add', () => {
  let project: string;
  let originalCwd: string;
  let config: Config;

  beforeEach(async () => {
    originalCwd = process.cwd();
    config = await Config.load(process.env.OCLIF_TEST_ROOT ?? originalCwd);
    project = fs.mkdtempSync(join(tmpdir(), 'catalyst-add-cmd-'));
    setGitIdentityEnv();
    renderScaffold(getBaseTemplatesDir(), project, config.version, basename(project));
    bootstrapScaffoldRepository(project);
    process.chdir(project);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    clearGitIdentityEnv();
    fs.rmSync(project, { force: true, recursive: true });
  });

  const buildCommand = (argv: string[]): SpyAdd => new SpyAdd(argv, config);
  const exists = (...segments: string[]): boolean => fs.existsSync(join(project, ...segments));

  it('takes a package positional, no scope argument and no force flag', () => {
    expect(Add.args).to.have.property('package');
    expect(Add.args).to.not.have.property('scope');
    expect(Add.args.package.required).to.not.equal(true);
    expect(Add.flags).to.not.have.property('force');
  });

  it('installs a positional package through the vendor branch without opening a prompt', async () => {
    const command = buildCommand(['tools']);

    await command.run();

    expect(command.prompts, 'no prompt when the package is given').to.have.length(0);
    expect(exists('backend', 'src', '@api', 'tools', 'tools.module.ts')).to.be.true;
    expect(exists('frontend', 'src', 'app', 'domains', 'admin', 'apps', 'tools', 'tools.routes.ts')).to.be.true;
    expect(readProjectLockfile(project)?.packages).to.deep.equal([{ name: 'tools' }]);
    expect(git(project, 'rev-list', '--count', 'aurora/scaffold')).to.equal('2');
    expect(git(project, 'status', '--porcelain')).to.equal('');
  });

  it('installs identity with iam, o-auth and the tools it requires, and their business rules', async () => {
    await buildCommand(['identity']).run();

    for (const tree of ['iam', 'o-auth', 'tools']) {
      expect(exists('backend', 'src', '@app', tree), `backend ${tree}`).to.be.true;
      expect(exists('frontend', 'src', 'app', 'domains', 'admin', 'apps', tree), `frontend ${tree}`).to.be.true;
    }

    expect(readProjectLockfile(project)?.packages).to.deep.equal([{ name: 'identity' }, { name: 'tools' }]);

    for (const bc of ['iam', 'o-auth', 'tools']) {
      const sidecar = join(getBaseTemplatesDir(), 'backend', 'business-rules', bc);
      const expected = fs.readdirSync(sidecar).sort();

      expect(expected.length, `the ${bc} sidecar must hold rule files`).to.be.greaterThan(0);
      expect(fs.readdirSync(join(project, 'blueprint', bc, 'business-rules')).sort(), bc).to.deep.equal(expected);
    }
  });

  describe('--from', () => {
    it('is a string flag documented in the help, with the repository fetch it triggers', () => {
      expect(Add.flags).to.have.property('from');
      expect(Add.flags.from.type).to.equal('option');
      expect(Add.description).to.contain('--from').and.to.contain('tag equal to');
    });

    it('requires the package argument, opens no prompt and changes nothing', async () => {
      const tip = git(project, 'rev-parse', 'aurora/scaffold');
      const command = buildCommand(['--from', 'file:///nowhere']);

      let failure: Error | undefined;

      try {
        await command.run();
      } catch (error) {
        failure = error as Error;
      }

      expect(failure?.message).to.match(/--from.*package/);
      expect(command.prompts).to.have.length(0);
      expect(git(project, 'rev-parse', 'aurora/scaffold')).to.equal(tip);
    });

    it('installs a package fetched from the repository tag equal to the CLI version', async () => {
      const url = commitRepositoryTree(
        join(project, '..', `portal-repo-${Date.now()}`),
        {
          'backend/packages/portal/package.yaml':
            'name: portal\nlabel: Portal\nkind: framework-solution\nrepository: https://example.com/org/portal.repo\nbackend:\n  paths: [src/@app/portal]\n',
          'backend/packages/portal/src/@app/portal/portal.ts': '// portal',
        },
        config.version,
      );

      await buildCommand(['portal', '--from', url]).run();

      expect(exists('backend', 'src', '@app', 'portal', 'portal.ts')).to.be.true;
      expect(readProjectLockfile(project)?.packages).to.deep.equal([{ name: 'portal', source: url }]);
    });
  });

  it('prompts once, from the single catalog, when no package is given', async () => {
    const command = buildCommand([]);

    await command.run();

    expect(command.prompts).to.have.length(1);
    expect(command.prompts[0].map((p) => p.name)).to.deep.equal(
      loadTemplatePackageManifests(getBaseTemplatesDir()).map((p) => p.name),
    );
    expect(exists('backend', 'src', '@api', 'tools', 'tools.module.ts')).to.be.true;
  });

  for (const unknown of ['back', 'front', 'nope']) {
    it(`fails "add ${unknown}" naming the valid packages, before any git write`, async () => {
      const tip = git(project, 'rev-parse', 'aurora/scaffold');

      const { error } = await runCommand(['add', unknown]);

      expect(error, `"${unknown}" must be rejected`).to.exist;
      for (const manifest of loadTemplatePackageManifests(getBaseTemplatesDir())) {
        expect(error!.message).to.include(manifest.name);
      }

      expect(git(project, 'rev-parse', 'aurora/scaffold')).to.equal(tip);
      expect(exists('backend', 'src', '@api', 'tools')).to.be.false;
    });
  }

  it('rejects the removed --force flag and changes nothing', async () => {
    const tip = git(project, 'rev-parse', 'aurora/scaffold');

    const { error } = await runCommand(['add', 'tools', '--force']);

    expect(error).to.exist;
    expect(git(project, 'rev-parse', 'aurora/scaffold')).to.equal(tip);
    expect(exists('backend', 'src', '@api', 'tools')).to.be.false;
  });

  it('names how to restore a pristine file and how to undo an add in its help', () => {
    expect(Add.description).to.contain('git checkout aurora/scaffold -- <path>');
    expect(Add.description).to.contain('git merge --abort');
    expect(Add.description).to.contain('git reset --hard ORIG_HEAD');
  });

  it('describes the lockfile refusals, the vendor branch and the post-merge steps in its help', () => {
    expect(Add.description).to.contain('aurora.lock.yaml');
    expect(Add.description).to.contain('refuses to run without it');
    expect(Add.description).to.contain('differs from the one recorded in the lockfile');
    expect(Add.description).to.contain('aurora/scaffold');
    expect(Add.description).to.contain('installs the dependencies');
    expect(Add.description).to.contain('names the post-merge steps without running them');
  });
});
