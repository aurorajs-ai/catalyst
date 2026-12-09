/**
 * `installPackage` — `catalyst add` through the vendor branch. Real git repositories in temp dirs;
 * the templates are small fixture trees with two packages (`beta` requires `alpha`).
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';

import type { PostMergeSteps } from '../../../src/generator/handlers/post-merge.handler.js';

import { readProjectLockfile } from '../../../src/generator/domain/project-lockfile-io.js';
import { installPackage } from '../../../src/generator/handlers/install-package.handler.js';
import { upgradeProject } from '../../../src/generator/handlers/upgrade.handler.js';
import {
  bootstrapScaffoldRepository,
  renderScaffold,
} from '../../../src/generator/handlers/monorepo.handler.js';
import { clearGitIdentityEnv, commitRepositoryTree, git, setGitIdentityEnv, writeTree } from './scaffold-fixtures.js';

const CLI_VERSION = '2.1.0';
const ALPHA_FILE = 'backend/src/@app/alpha/alpha.ts';

/** The post-merge steps spawn pnpm: every test that does not observe them injects these. */
const NO_STEPS: PostMergeSteps = {
  installDependencies() {},
  regenerateBusinessRulesIndex() {},
  regenerateGraphqlTypes() {},
};

const ALPHA_V1 = ['// alpha first line', 'const a = 1;', 'const b = 2;', 'const c = 3;', '// alpha last line', ''].join('\n');

const TEMPLATES: Record<string, string> = {
  'backend/application/package.json': '{\n  "dependencies": {},\n  "name": "back"\n}\n',
  'backend/application/src/main.ts': '// back',
  'backend/packages/alpha/package.yaml':
    'name: alpha\nlabel: Alpha\nkind: framework\nbackend:\n  paths: [src/@app/alpha]\n',
  'backend/packages/alpha/src/@app/alpha/alpha.ts': ALPHA_V1,
  'backend/packages/beta/package.yaml':
    'name: beta\nlabel: Beta\nkind: framework\nrequires: [alpha]\nbackend:\n  paths: [src/@app/beta]\n',
  'backend/packages/beta/src/@app/beta/beta.ts': '// beta',
  'frontend/application/package.json': '{\n  "dependencies": {},\n  "name": "front"\n}\n',
  'frontend/application/src/main.ts': '// front',
  'monorepo/package.json': '{}',
};

function recordingSteps(calls: string[]): PostMergeSteps {
  return {
    installDependencies: () => calls.push('install'),
    regenerateBusinessRulesIndex: () => calls.push('business-rules'),
    regenerateGraphqlTypes: () => calls.push('graphql'),
  };
}

describe('installPackage — catalyst add through aurora/scaffold', () => {
  let tempDir: string;
  let templates: string;
  let project: string;

  function createProject(): void {
    writeTree(templates, TEMPLATES);
    renderScaffold(templates, project, CLI_VERSION, basename(project));
    bootstrapScaffoldRepository(project);
  }

  function add(requested: string, options: { afterMerge?: () => void; cliVersion?: string; from?: string; log?: (m: string) => void; steps?: PostMergeSteps } = {}) {
    return installPackage({
      afterMerge: options.afterMerge,
      cliVersion: options.cliVersion ?? CLI_VERSION,
      from: options.from,
      log: options.log,
      postMergeSteps: options.steps ?? NO_STEPS,
      projectDir: project,
      requested,
      templatesDir: templates,
    });
  }

  const scaffoldTip = (): string => git(project, 'rev-parse', 'aurora/scaffold');

  beforeEach(() => {
    tempDir = fs.mkdtempSync(join(tmpdir(), 'aurora-add-'));
    templates = join(tempDir, 'templates');
    project = join(tempDir, 'project');
    setGitIdentityEnv();
  });

  afterEach(() => {
    clearGitIdentityEnv();
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  it('adds one commit on aurora/scaffold and merges it, recording the package in the lockfile', () => {
    createProject();
    const before = scaffoldTip();

    const result = add('alpha');

    expect(result.status).to.equal('merged');
    expect(git(project, 'rev-list', '--count', 'aurora/scaffold')).to.equal('2');
    expect(git(project, 'rev-parse', 'aurora/scaffold^')).to.equal(before);
    expect(git(project, 'show', `aurora/scaffold:${ALPHA_FILE}`)).to.equal(ALPHA_V1.trimEnd());
    expect(fs.readFileSync(join(project, ALPHA_FILE), 'utf8')).to.equal(ALPHA_V1);
    expect(readProjectLockfile(project)).to.deep.equal({ cliVersion: CLI_VERSION, packages: [{ name: 'alpha' }] });
    git(project, 'merge-base', '--is-ancestor', 'aurora/scaffold', 'HEAD'); // exits non-zero when the tip is not merged
    expect(git(project, 'status', '--porcelain')).to.equal('');
  });

  it('never copies the package manifest into the project', () => {
    createProject();

    add('alpha');

    expect(fs.existsSync(join(project, 'backend', 'package.yaml'))).to.equal(false);
  });

  it('installs the missing requirements in the same commit and prints the plan first', () => {
    createProject();
    const lines: string[] = [];

    const result = add('beta', { log: (message) => lines.push(message) });

    expect(result.plan.added).to.deep.equal(['alpha', 'beta']);
    expect(git(project, 'rev-list', '--count', 'aurora/scaffold')).to.equal('2');
    expect(fs.existsSync(join(project, ALPHA_FILE))).to.equal(true);
    expect(fs.existsSync(join(project, 'backend/src/@app/beta/beta.ts'))).to.equal(true);
    expect(readProjectLockfile(project)?.packages).to.deep.equal([{ name: 'alpha' }, { name: 'beta' }]);
    expect(lines.join('\n')).to.contain('+ alpha (required)').and.to.contain('+ beta (requested)');
  });

  it('is a no-op when the package is installed and the tip is merged', () => {
    createProject();
    add('alpha');
    const head = git(project, 'rev-parse', 'HEAD');
    const tip = scaffoldTip();

    const result = add('alpha');

    expect(result.status).to.equal('up-to-date');
    expect(scaffoldTip()).to.equal(tip);
    expect(git(project, 'rev-parse', 'HEAD')).to.equal(head);
  });

  it('keeps a developer edit when a later render changes a different part of the file', () => {
    createProject();
    add('alpha');
    fs.writeFileSync(join(project, ALPHA_FILE), ALPHA_V1.replace('// alpha first line', '// developer line'));
    git(project, 'commit', '-am', 'feat: developer edit');
    writeTree(templates, { 'backend/packages/alpha/src/@app/alpha/alpha.ts': ALPHA_V1.replace('// alpha last line', '// alpha last line v2') });

    const result = add('beta');

    expect(result.status).to.equal('merged');
    const merged = fs.readFileSync(join(project, ALPHA_FILE), 'utf8');
    expect(merged).to.contain('// developer line').and.to.contain('// alpha last line v2');
  });

  it('stops on a conflict, lists the files, leaves the merge in progress and runs no post-merge step', () => {
    createProject();
    add('alpha');
    fs.writeFileSync(join(project, ALPHA_FILE), ALPHA_V1.replace('const b = 2;', 'const b = 20;'));
    git(project, 'commit', '-am', 'feat: developer edit');
    writeTree(templates, { 'backend/packages/alpha/src/@app/alpha/alpha.ts': ALPHA_V1.replace('const b = 2;', 'const b = 99;') });
    let afterMergeCalls = 0;

    const result = add('beta', { afterMerge() {
        afterMergeCalls += 1;
      } });

    expect(result.status).to.equal('conflicts');
    expect(result.conflicts).to.deep.equal([ALPHA_FILE]);
    expect(git(project, 'rev-parse', '-q', '--verify', 'MERGE_HEAD')).to.not.equal('');
    expect(afterMergeCalls).to.equal(0);
  });

  it('runs the post-merge seam once after a clean merge', () => {
    createProject();
    let afterMergeCalls = 0;

    add('alpha', { afterMerge() {
        afterMergeCalls += 1;
      } });

    expect(afterMergeCalls).to.equal(1);
  });

  describe('post-merge steps', () => {
    const GAMMA: Record<string, string> = {
      'backend/packages/gamma/package.yaml': [
        'name: gamma',
        'label: Gamma',
        'kind: framework',
        'env:',
        '  GAMMA_DEFAULT: dev',
        '  GAMMA_REQUIRED: null',
        'backend:',
        '  paths:',
        '    - src/@app/gamma',
        '    - src/database/migrations/0001_gamma.sql',
        '    - src/database/procedures/gamma_proc',
        '',
      ].join('\n'),
      'backend/packages/gamma/src/@app/gamma/gamma.ts': '// gamma',
      'backend/packages/gamma/src/database/migrations/0001_gamma.sql': 'select 1;',
      'backend/packages/gamma/src/database/procedures/gamma_proc/definition.sql': 'select 2;',
    };

    it('runs install, GraphQL types and the rules index after a clean add and prints the banner', () => {
      createProject();
      writeTree(templates, GAMMA);
      fs.mkdirSync(join(project, 'backend'), { recursive: true });
      fs.writeFileSync(join(project, 'backend', '.env'), 'EXISTING=1\n');
      const calls: string[] = [];
      const lines: string[] = [];

      add('gamma', { log: (message) => lines.push(message), steps: recordingSteps(calls) });

      expect(calls).to.deep.equal(['install', 'graphql', 'business-rules']);
      const env = fs.readFileSync(join(project, 'backend', '.env'), 'utf8');
      expect(env).to.contain('EXISTING=1').and.to.contain('GAMMA_DEFAULT=dev');
      expect(env).to.not.contain('GAMMA_REQUIRED');
      const banner = lines.join('\n');
      expect(banner).to.contain('pnpm db:generate --name gamma');
      expect(banner).to.contain('GAMMA_REQUIRED');
      expect(banner).to.contain('0001_gamma').and.to.contain('gamma_proc');
      expect(banner).to.contain('POST /tools/migration/run-scripts');
    });

    it('names the .env keys of the added package after a conflicted merge: valued with their value, required to set', () => {
      createProject();
      writeTree(templates, GAMMA);
      writeTree(project, { 'backend/src/@app/gamma/gamma.ts': '// developer gamma' });
      git(project, 'add', '-A');
      git(project, 'commit', '-qm', 'feat: developer gamma');
      const lines: string[] = [];

      const result = add('gamma', { log: (message) => lines.push(message) });

      expect(result.status).to.equal('conflicts');
      const output = lines.join('\n');
      expect(output).to.contain('  GAMMA_DEFAULT=dev');
      expect(output).to.match(/required keys[^\n]*\n {2}GAMMA_REQUIRED/);
      expect(fs.existsSync(join(project, 'backend', '.env'))).to.equal(false);
    });

    it('names the failed and the remaining steps and the pending keys when a step throws, then throws', () => {
      createProject();
      writeTree(templates, GAMMA);
      const lines: string[] = [];

      expect(() =>
        add('gamma', {
          log: (message) => lines.push(message),
          steps: {
            ...NO_STEPS,
            installDependencies() {
              throw new Error('ENOTFOUND registry');
            },
          },
        }),
      ).to.throw(/"pnpm install" failed: ENOTFOUND registry.*Not run: .*pnpm back:graphql:types/s);

      const output = lines.join('\n');
      expect(output).to.contain('  GAMMA_DEFAULT=dev').and.to.contain('GAMMA_REQUIRED');
      expect(output).to.contain('pnpm br:generate');
    });

    it('runs none of them after a conflicted merge and names them in the output', () => {
      createProject();
      add('alpha');
      fs.writeFileSync(join(project, ALPHA_FILE), ALPHA_V1.replace('const b = 2;', 'const b = 20;'));
      git(project, 'commit', '-am', 'feat: developer edit');
      writeTree(templates, { 'backend/packages/alpha/src/@app/alpha/alpha.ts': ALPHA_V1.replace('const b = 2;', 'const b = 99;') });
      const calls: string[] = [];
      const lines: string[] = [];

      const result = add('beta', { log: (message) => lines.push(message), steps: recordingSteps(calls) });

      expect(result.status).to.equal('conflicts');
      expect(calls).to.deep.equal([]);
      expect(lines.join('\n')).to.contain('pnpm install').and.to.contain('pnpm back:graphql:types');
    });
  });

  it('keeps the declared pipeline set and its lockfile field when it adds another package', () => {
    createProject();
    writeTree(templates, { 'pipeline/github/coolify/backend/Dockerfile': 'FROM node\n' });
    fs.appendFileSync(join(project, 'aurora.lock.yaml'), 'pipeline: github/coolify\n');
    git(project, 'commit', '-qam', 'chore: declare the pipeline set');
    upgradeProject({ cliVersion: CLI_VERSION, postMergeSteps: NO_STEPS, projectDir: project, templatesDir: templates });
    expect(fs.readFileSync(join(project, 'backend/Dockerfile'), 'utf8')).to.equal('FROM node\n');

    add('alpha');

    expect(fs.readFileSync(join(project, 'backend/Dockerfile'), 'utf8')).to.equal('FROM node\n');
    expect(git(project, 'show', 'aurora/scaffold:backend/Dockerfile')).to.equal('FROM node');
    expect(readProjectLockfile(project)?.pipeline).to.equal('github/coolify');
  });

  it('refuses when the CLI version differs from the lockfile, naming both and catalyst upgrade', () => {
    createProject();
    const tip = scaffoldTip();
    const head = git(project, 'rev-parse', 'HEAD');

    expect(() => add('alpha', { cliVersion: '2.2.0' })).to.throw(/2\.1\.0.*2\.2\.0.*catalyst upgrade/s);

    expect(scaffoldTip()).to.equal(tip);
    expect(git(project, 'rev-parse', 'HEAD')).to.equal(head);
    expect(git(project, 'status', '--porcelain')).to.equal('');
  });

  it('refuses a project without the lockfile before any git write', () => {
    createProject();
    git(project, 'rm', '-q', 'aurora.lock.yaml');
    git(project, 'commit', '-qm', 'chore: drop lockfile');
    const tip = scaffoldTip();

    expect(() => add('alpha')).to.throw(/aurora\.lock\.yaml/);

    expect(scaffoldTip()).to.equal(tip);
  });

  it('fails on an unknown package naming the valid ones, before any git write', () => {
    createProject();
    const tip = scaffoldTip();

    expect(() => add('nope')).to.throw(/Unknown package "nope".*alpha, beta/);

    expect(scaffoldTip()).to.equal(tip);
    expect(git(project, 'status', '--porcelain')).to.equal('');
  });

  it('fails on a requires cycle before any git write', () => {
    writeTree(templates, {
      ...TEMPLATES,
      'backend/packages/alpha/package.yaml':
        'name: alpha\nlabel: Alpha\nkind: framework\nrequires: [beta]\nbackend:\n  paths: [src/@app/alpha]\n',
    });
    renderScaffold(templates, project, CLI_VERSION, basename(project));
    bootstrapScaffoldRepository(project);
    const tip = scaffoldTip();

    expect(() => add('alpha')).to.throw(/cycle.*alpha.*beta/s);

    expect(scaffoldTip()).to.equal(tip);
  });
  describe('--from: a package fetched from its repository', () => {
    const portalManifest = (extra = ''): string =>
      `name: portal\nlabel: Portal\nkind: framework-solution\nrepository: https://example.com/org/portal.repo\nrequires: [alpha]\nbackend:\n  modules: [portal]\n  paths: [src/@app/portal]\n${extra}`;
    const PORTAL_FILE = 'backend/src/@app/portal/portal.ts';
    const portalTree = (version: string): Record<string, string> => ({
      'backend/packages/portal/package.yaml': portalManifest(),
      'backend/packages/portal/src/@app/portal/portal.ts': `// portal ${version}`,
    });
    let repository: string;

    beforeEach(() => {
      repository = join(tempDir, 'portal-repo');
    });

    function assertNothingChanged(tip: string, head: string): void {
      expect(scaffoldTip()).to.equal(tip);
      expect(git(project, 'rev-parse', 'HEAD')).to.equal(head);
      expect(git(project, 'status', '--porcelain')).to.equal('');
    }

    it('fetches the tag equal to cliVersion, adds the missing requirements and records the source', () => {
      createProject();
      const url = commitRepositoryTree(repository, portalTree('v1'), CLI_VERSION);
      commitRepositoryTree(repository, portalTree('untagged head'));

      const result = add('portal', { from: url });

      expect(result.status).to.equal('merged');
      expect(result.plan.added).to.deep.equal(['alpha', 'portal']);
      expect(fs.readFileSync(join(project, PORTAL_FILE), 'utf8')).to.equal('// portal v1');
      expect(fs.existsSync(join(project, ALPHA_FILE))).to.equal(true);
      expect(readProjectLockfile(project)?.packages).to.deep.equal([
        { name: 'alpha' },
        { name: 'portal', source: url },
      ]);
      expect(fs.readFileSync(join(project, 'backend/src/app.module.ts'), 'utf8')).to.contain('PortalModule');
    });

    it('fails naming the URL and the tag when the tag is missing, changing nothing', () => {
      createProject();
      const url = commitRepositoryTree(repository, portalTree('v1'), '9.9.9');
      const tip = scaffoldTip();
      const head = git(project, 'rev-parse', 'HEAD');

      expect(() => add('portal', { from: url })).to.throw(new RegExp(`${url}.*${CLI_VERSION.replaceAll('.', String.raw`\.`)}`, 's'));

      assertNothingChanged(tip, head);
    });

    it('fails naming the URL and the package when the tree carries no manifest of it', () => {
      createProject();
      const url = commitRepositoryTree(repository, { 'README.md': 'nothing here' }, CLI_VERSION);
      const tip = scaffoldTip();
      const head = git(project, 'rev-parse', 'HEAD');

      expect(() => add('portal', { from: url })).to.throw(new RegExp(`portal.*${url}.*${CLI_VERSION.replaceAll('.', String.raw`\.`)}`, 's'));

      assertNothingChanged(tip, head);
    });

    it('fails when the tree carries another package as well, changing nothing', () => {
      createProject();
      const url = commitRepositoryTree(
        repository,
        {
          ...portalTree('v1'),
          'backend/packages/extra/package.yaml': 'name: extra\nlabel: Extra\nkind: framework\n',
        },
        CLI_VERSION,
      );
      const tip = scaffoldTip();
      const head = git(project, 'rev-parse', 'HEAD');

      expect(() => add('portal', { from: url })).to.throw(new RegExp(`portal.*${url}.*${CLI_VERSION.replaceAll('.', String.raw`\.`)}.*extra`, 's'));

      assertNothingChanged(tip, head);
    });

    it('fails naming the package and both URLs when it is locked with another source, changing nothing', () => {
      createProject();
      const url = commitRepositoryTree(repository, portalTree('v1'), CLI_VERSION);

      add('portal', { from: url });

      const tip = scaffoldTip();
      const head = git(project, 'rev-parse', 'HEAD');
      const other = `file://${join(tempDir, 'other-repo')}`;

      expect(() => add('portal', { from: other })).to.throw(
        new RegExp(`"portal".*${url}.*${other}.*aurora\\.lock\\.yaml`, 's'),
      );

      assertNothingChanged(tip, head);
    });

    it('stays a no-op when the package is locked with the same source', () => {
      createProject();
      const url = commitRepositoryTree(repository, portalTree('v1'), CLI_VERSION);

      add('portal', { from: url });

      expect(add('portal', { from: url }).status).to.equal('up-to-date');
    });

    it('fails naming the package when the CLI ships that name, changing nothing', () => {
      createProject();
      const url = commitRepositoryTree(repository, portalTree('v1'), CLI_VERSION);
      const tip = scaffoldTip();
      const head = git(project, 'rev-parse', 'HEAD');

      expect(() => add('alpha', { from: url })).to.throw(/"alpha".*ships/);

      assertNothingChanged(tip, head);
    });

    it('fails naming the URL when the repository cannot be read, changing nothing', () => {
      createProject();
      const url = `file://${join(tempDir, 'does-not-exist')}`;
      const tip = scaffoldTip();
      const head = git(project, 'rev-parse', 'HEAD');

      expect(() => add('portal', { from: url })).to.throw(new RegExp(url));

      assertNothingChanged(tip, head);
    });

    it('never reads a URL as a git option', () => {
      createProject();
      const tip = scaffoldTip();
      const marker = join(tempDir, 'option-was-run');

      expect(() => add('portal', { from: `--upload-pack=touch ${marker}` })).to.throw();

      expect(fs.existsSync(marker)).to.equal(false);
      expect(scaffoldTip()).to.equal(tip);
    });

    it('removes its temporary clone even when the fetch fails', () => {
      createProject();
      const before = fs.readdirSync(tmpdir()).filter((name) => name.startsWith('catalyst-fetch-'));

      expect(() => add('portal', { from: `file://${join(tempDir, 'does-not-exist')}` })).to.throw();

      expect(fs.readdirSync(tmpdir()).filter((name) => name.startsWith('catalyst-fetch-'))).to.deep.equal(before);
    });
  });
});
