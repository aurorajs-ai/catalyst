/**
 * `upgradeProject` — `catalyst upgrade` rendering the scaffold plus the locked packages. Real git
 * repositories in temp dirs; the templates are small fixture trees.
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
import { upgradeProject } from '../../../src/generator/handlers/upgrade.handler.js';
import { clearGitIdentityEnv, git, setGitIdentityEnv, writeTree } from './scaffold-fixtures.js';

/** The post-merge steps spawn pnpm: every test that does not observe them injects these. */
const NO_STEPS: PostMergeSteps = {
  installDependencies() {},
  regenerateBusinessRulesIndex() {},
  regenerateGraphqlTypes() {},
};

const OLD_VERSION = '2.1.0';
const NEW_VERSION = '2.2.0';
const ALPHA_FILE = 'backend/src/@app/alpha/alpha.ts';

const TEMPLATES: Record<string, string> = {
  'backend/application/package.json': '{\n  "dependencies": {},\n  "name": "back"\n}\n',
  'backend/application/src/main.ts': '// back',
  'backend/packages/alpha/package.yaml':
    'name: alpha\nlabel: Alpha\nbackend:\n  paths: [src/@app/alpha]\n',
  'backend/packages/alpha/src/@app/alpha/alpha.ts': '// alpha v1',
  'backend/packages/beta/package.yaml':
    'name: beta\nlabel: Beta\nrequires: [alpha]\nbackend:\n  paths: [src/@app/beta]\n',
  'backend/packages/beta/src/@app/beta/beta.ts': '// beta v1',
  'frontend/application/package.json': '{\n  "dependencies": {},\n  "name": "front"\n}\n',
  'frontend/application/src/main.ts': '// front',
  'monorepo/package.json': '{}',
};

describe('upgradeProject — catalyst upgrade through aurora/scaffold', () => {
  let tempDir: string;
  let templates: string;
  let project: string;

  /** A project created at OLD_VERSION with `beta` (and so `alpha`) installed. */
  function createInstalledProject(): void {
    writeTree(templates, TEMPLATES);
    renderScaffold(templates, project, OLD_VERSION);
    bootstrapScaffoldRepository(project);
    installPackage({
      afterMerge() {},
      cliVersion: OLD_VERSION,
      projectDir: project,
      requested: 'beta',
      templatesDir: templates,
    });
  }

  function upgrade(options: { afterMerge?: () => void; cliVersion?: string; log?: (m: string) => void; steps?: PostMergeSteps } = {}) {
    return upgradeProject({
      afterMerge: options.afterMerge,
      cliVersion: options.cliVersion ?? NEW_VERSION,
      log: options.log,
      postMergeSteps: options.steps ?? NO_STEPS,
      projectDir: project,
      templatesDir: templates,
    });
  }

  beforeEach(() => {
    tempDir = fs.mkdtempSync(join(tmpdir(), 'aurora-upgrade-project-'));
    templates = join(tempDir, 'templates');
    project = join(tempDir, 'project');
    setGitIdentityEnv();
  });

  afterEach(() => {
    clearGitIdentityEnv();
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  it('renders the full locked set with the current CLI, in one scaffold commit', () => {
    createInstalledProject();
    writeTree(templates, {
      'backend/packages/alpha/src/@app/alpha/alpha.ts': '// alpha v2',
      'backend/packages/beta/src/@app/beta/beta.ts': '// beta v2',
    });
    const commits = Number(git(project, 'rev-list', '--count', 'aurora/scaffold'));

    const result = upgrade();

    expect(result.status).to.equal('merged');
    expect(Number(git(project, 'rev-list', '--count', 'aurora/scaffold'))).to.equal(commits + 1);
    expect(fs.readFileSync(join(project, ALPHA_FILE), 'utf8')).to.equal('// alpha v2');
    expect(fs.readFileSync(join(project, 'backend/src/@app/beta/beta.ts'), 'utf8')).to.equal('// beta v2');
  });

  it('records the running CLI version in the lockfile and keeps the package set', () => {
    createInstalledProject();

    upgrade();

    expect(readProjectLockfile(project)).to.deep.equal({
      cliVersion: NEW_VERSION,
      packages: ['alpha', 'beta'],
    });
  });

  it('refuses a project without the lockfile, changing nothing', () => {
    createInstalledProject();
    git(project, 'rm', '-q', 'aurora.lock.yaml');
    git(project, 'commit', '-qm', 'chore: drop lockfile');
    const tip = git(project, 'rev-parse', 'aurora/scaffold');
    const head = git(project, 'rev-parse', 'HEAD');

    expect(() => upgrade()).to.throw(/aurora\.lock\.yaml/);

    expect(git(project, 'rev-parse', 'aurora/scaffold')).to.equal(tip);
    expect(git(project, 'rev-parse', 'HEAD')).to.equal(head);
  });

  it('refuses a locked package the CLI no longer ships, naming it, before any git write', () => {
    createInstalledProject();
    fs.rmSync(join(templates, 'backend/packages/beta'), { force: true, recursive: true });
    const tip = git(project, 'rev-parse', 'aurora/scaffold');

    expect(() => upgrade()).to.throw(/beta/);

    expect(git(project, 'rev-parse', 'aurora/scaffold')).to.equal(tip);
    expect(git(project, 'status', '--porcelain')).to.equal('');
  });

  it('is up to date, without post-merge steps, when the rendering equals the merged tip', () => {
    createInstalledProject();
    let afterMergeCalls = 0;

    const result = upgrade({ afterMerge() { afterMergeCalls += 1; }, cliVersion: OLD_VERSION });

    expect(result.status).to.equal('up-to-date');
    expect(afterMergeCalls).to.equal(0);
  });

  it('runs the post-merge seam once after a clean merge', () => {
    createInstalledProject();
    let afterMergeCalls = 0;

    upgrade({ afterMerge() { afterMergeCalls += 1; } });

    expect(afterMergeCalls).to.equal(1);
  });

  it('runs the post-merge steps after a clean merge and names db:generate for the changed package', () => {
    createInstalledProject();
    writeTree(templates, { 'backend/packages/alpha/src/@app/alpha/alpha.ts': '// alpha v2' });
    const calls: string[] = [];
    const lines: string[] = [];

    upgrade({
      log: (message) => lines.push(message),
      steps: {
        installDependencies: () => calls.push('install'),
        regenerateBusinessRulesIndex: () => calls.push('business-rules'),
        regenerateGraphqlTypes: () => calls.push('graphql'),
      },
    });

    expect(calls).to.deep.equal(['install', 'graphql', 'business-rules']);
    const banner = lines.join('\n');
    expect(banner).to.contain('pnpm db:generate --name alpha');
    expect(banner).to.not.contain('pnpm db:generate --name beta');
  });

  it('runs no post-merge step after a conflicted merge and names them in the output', () => {
    createInstalledProject();
    fs.writeFileSync(join(project, ALPHA_FILE), '// developer alpha');
    git(project, 'commit', '-am', 'feat: developer edit');
    writeTree(templates, { 'backend/packages/alpha/src/@app/alpha/alpha.ts': '// alpha v2' });
    const calls: string[] = [];
    const lines: string[] = [];

    const result = upgrade({
      log: (message) => lines.push(message),
      steps: {
        installDependencies: () => calls.push('install'),
        regenerateBusinessRulesIndex: () => calls.push('business-rules'),
        regenerateGraphqlTypes: () => calls.push('graphql'),
      },
    });

    expect(result.status).to.equal('conflicts');
    expect(calls).to.deep.equal([]);
    expect(lines.join('\n')).to.contain('pnpm install').and.to.contain('pnpm back:graphql:types');
  });

  it('names the packages that changed after a conflicted merge, from the rendering against the previous scaffold tip', () => {
    createInstalledProject();
    fs.writeFileSync(join(project, ALPHA_FILE), '// developer alpha');
    git(project, 'commit', '-am', 'feat: developer edit');
    writeTree(templates, { 'backend/packages/alpha/src/@app/alpha/alpha.ts': '// alpha v2' });
    const lines: string[] = [];

    const result = upgrade({ log: (message) => lines.push(message) });

    expect(result.status).to.equal('conflicts');
    const output = lines.join('\n');
    expect(output).to.contain('  pnpm db:generate --name alpha');
    expect(output).to.not.contain('--name beta').and.to.not.contain('<package>');
  });

  describe('.env keys of the locked packages', () => {
    const ALPHA_WITH_ENV = [
      'name: alpha',
      'label: Alpha',
      'env:',
      '  ALPHA_EXISTING: theirs',
      '  ALPHA_NEW: fresh',
      '  ALPHA_REQUIRED: null',
      'backend:',
      '  paths: [src/@app/alpha]',
      '',
    ].join('\n');

    it('writes the valued keys a locked package lacks, keeps an existing value and writes no required key', () => {
      createInstalledProject();
      writeTree(templates, { 'backend/packages/alpha/package.yaml': ALPHA_WITH_ENV });
      fs.mkdirSync(join(project, 'backend'), { recursive: true });
      fs.writeFileSync(join(project, 'backend', '.env'), 'ALPHA_EXISTING=mine\n');
      const lines: string[] = [];

      upgrade({ log: (message) => lines.push(message) });

      const env = fs.readFileSync(join(project, 'backend', '.env'), 'utf8');
      expect(env).to.contain('ALPHA_EXISTING=mine').and.to.contain('ALPHA_NEW=fresh');
      expect(env).to.not.contain('theirs').and.to.not.contain('ALPHA_REQUIRED');
      expect(lines.join('\n')).to.match(/required keys[^\n]*\n {2}ALPHA_REQUIRED/);
    });

    it('names the keys to write and to set after a conflicted merge, writing none', () => {
      createInstalledProject();
      writeTree(templates, {
        'backend/packages/alpha/package.yaml': ALPHA_WITH_ENV,
        'backend/packages/alpha/src/@app/alpha/alpha.ts': '// alpha v2',
      });
      fs.writeFileSync(join(project, ALPHA_FILE), '// developer alpha');
      git(project, 'commit', '-am', 'feat: developer edit');
      const lines: string[] = [];

      const result = upgrade({ log: (message) => lines.push(message) });

      expect(result.status).to.equal('conflicts');
      const output = lines.join('\n');
      expect(output).to.contain('  ALPHA_NEW=fresh').and.to.contain('  ALPHA_EXISTING=theirs');
      expect(output).to.match(/required keys[^\n]*\n {2}ALPHA_REQUIRED/);
      expect(fs.existsSync(join(project, 'backend', '.env'))).to.equal(false);
    });
  });

  it('reports the conflicted paths, and merges again after an abort without a second scaffold commit', () => {
    createInstalledProject();
    fs.writeFileSync(join(project, ALPHA_FILE), '// developer alpha');
    git(project, 'commit', '-am', 'feat: developer edit');
    writeTree(templates, { 'backend/packages/alpha/src/@app/alpha/alpha.ts': '// alpha v2' });

    expect(upgrade()).to.deep.equal({ conflicts: [ALPHA_FILE], status: 'conflicts' });
    git(project, 'merge', '--abort');
    const scaffoldCommits = git(project, 'rev-list', '--count', 'aurora/scaffold');

    expect(upgrade()).to.deep.equal({ conflicts: [ALPHA_FILE], status: 'conflicts' });
    expect(git(project, 'rev-list', '--count', 'aurora/scaffold')).to.equal(scaffoldCommits);
  });
});
