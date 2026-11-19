/**
 * `installPackage` — `catalyst add` through the vendor branch. Real git repositories in temp dirs;
 * the templates are small fixture trees with two packages (`beta` requires `alpha`).
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { PostMergeSteps } from '../../../src/generator/handlers/post-merge.handler.js';

import { readProjectLockfile } from '../../../src/generator/domain/project-lockfile-io.js';
import { installPackage } from '../../../src/generator/handlers/install-package.handler.js';
import {
  bootstrapScaffoldRepository,
  renderScaffold,
} from '../../../src/generator/handlers/monorepo.handler.js';
import { clearGitIdentityEnv, git, setGitIdentityEnv, writeTree } from './scaffold-fixtures.js';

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
    renderScaffold(templates, project, CLI_VERSION);
    bootstrapScaffoldRepository(project);
  }

  function add(requested: string, options: { afterMerge?: () => void; cliVersion?: string; log?: (m: string) => void; steps?: PostMergeSteps } = {}) {
    return installPackage({
      afterMerge: options.afterMerge,
      cliVersion: options.cliVersion ?? CLI_VERSION,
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
    expect(readProjectLockfile(project)).to.deep.equal({ cliVersion: CLI_VERSION, packages: ['alpha'] });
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
    expect(readProjectLockfile(project)?.packages).to.deep.equal(['alpha', 'beta']);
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
    renderScaffold(templates, project, CLI_VERSION);
    bootstrapScaffoldRepository(project);
    const tip = scaffoldTip();

    expect(() => add('alpha')).to.throw(/cycle.*alpha.*beta/s);

    expect(scaffoldTip()).to.equal(tip);
  });
});
