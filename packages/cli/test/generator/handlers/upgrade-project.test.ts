/**
 * `upgradeProject` — `catalyst upgrade` rendering the scaffold plus the locked packages. Real git
 * repositories in temp dirs; the templates are small fixture trees.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';

import type { PostMergeSteps } from '../../../src/generator/handlers/post-merge.handler.js';

import { readProjectLockfile } from '../../../src/generator/domain/project-lockfile-io.js';
import { installPackage } from '../../../src/generator/handlers/install-package.handler.js';
import {
  bootstrapScaffoldRepository,
  renderScaffold,
} from '../../../src/generator/handlers/monorepo.handler.js';
import { upgradeProject } from '../../../src/generator/handlers/upgrade.handler.js';
import { clearGitIdentityEnv, commitRepositoryTree, git, setGitIdentityEnv, writeTree } from './scaffold-fixtures.js';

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
    'name: alpha\nlabel: Alpha\nkind: framework\nbackend:\n  paths: [src/@app/alpha]\n',
  'backend/packages/alpha/src/@app/alpha/alpha.ts': '// alpha v1',
  'backend/packages/beta/package.yaml':
    'name: beta\nlabel: Beta\nkind: framework\nrequires: [alpha]\nbackend:\n  paths: [src/@app/beta]\n',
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
  function createInstalledProject(projectName = basename(project)): void {
    writeTree(templates, TEMPLATES);
    renderScaffold(templates, project, OLD_VERSION, projectName);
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
      packages: [{ name: 'alpha' }, { name: 'beta' }],
    });
  });

  it('names the board after the project folder, renaming a board the scaffold named otherwise', () => {
    writeTree(templates, { 'monorepo/.backlog/config.yml': 'project_name: "catalyst"\n' });
    createInstalledProject('catalyst');

    upgrade();

    expect(fs.readFileSync(join(project, '.backlog', 'config.yml'), 'utf8')).to.equal('project_name: "project"\n');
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

    expect(() => upgrade()).to.throw(/beta.*Leave a package the CLI no longer ships/s);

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
      'kind: framework',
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

  describe('preflight', () => {
    const OLD_MODULE = 'blueprint/iam/account.aurora.yaml';
    const NEW_MODULE = 'blueprint/iam/account.module.yaml';

    function commitOldModuleFile(): void {
      writeTree(project, { [OLD_MODULE]: 'name: account\n' });
      git(project, 'add', '-A');
      git(project, 'commit', '-qm', 'feat: add module');
    }

    it('refuses a modified tracked file, naming it, with no commit and no rename', () => {
      createInstalledProject();
      commitOldModuleFile();
      fs.writeFileSync(join(project, ALPHA_FILE), '// uncommitted edit');
      const head = git(project, 'rev-parse', 'HEAD');

      expect(() => upgrade()).to.throw(new RegExp(`${ALPHA_FILE}[\\s\\S]*[Cc]ommit or stash`));

      expect(git(project, 'rev-parse', 'HEAD')).to.equal(head);
      expect(fs.existsSync(join(project, OLD_MODULE))).to.equal(true);
      expect(fs.existsSync(join(project, NEW_MODULE))).to.equal(false);
    });

    it('does not count an untracked file as a change', () => {
      createInstalledProject();
      writeTree(project, { 'scratch.txt': 'untracked' });

      expect(upgrade().status).to.equal('merged');
    });

    it('a refused upgrade does not migrate module files', () => {
      createInstalledProject();
      commitOldModuleFile();
      git(project, 'branch', '-D', 'aurora/scaffold');
      const head = git(project, 'rev-parse', 'HEAD');

      expect(() => upgrade()).to.throw(/aurora\/scaffold/);

      expect(git(project, 'rev-parse', 'HEAD')).to.equal(head);
      expect(fs.existsSync(join(project, OLD_MODULE))).to.equal(true);
    });

    it('leaves an old-named module file alone on a successful upgrade', () => {
      createInstalledProject();
      commitOldModuleFile();
      writeTree(templates, { 'backend/packages/alpha/src/@app/alpha/alpha.ts': '// alpha v2' });

      expect(upgrade().status).to.equal('merged');

      expect(fs.existsSync(join(project, OLD_MODULE))).to.equal(true);
      expect(fs.existsSync(join(project, NEW_MODULE))).to.equal(false);
      expect(git(project, 'log', '--format=%s')).to.not.contain('rename module definition files');
    });
  });

  describe('source entries: packages fetched from their repository', () => {
    const PORTAL_FILE = 'backend/src/@app/portal/portal.ts';
    const portalTree = (version: string): Record<string, string> => ({
      'backend/packages/portal/package.yaml':
        'name: portal\nlabel: Portal\nkind: framework-solution\nrepository: https://example.com/org/portal.repo\nrequires: [alpha]\nbackend:\n  modules: [portal]\n  paths: [src/@app/portal]\n',
      'backend/packages/portal/src/@app/portal/portal.ts': `// portal ${version}`,
    });
    let repository: string;
    let url: string;

    /** A project at OLD_VERSION with `portal` installed from its repository's tag OLD_VERSION. */
    function createProjectWithPortal(): void {
      repository = join(tempDir, 'portal-repo');
      url = commitRepositoryTree(repository, portalTree('v1'), OLD_VERSION);
      writeTree(templates, TEMPLATES);
      renderScaffold(templates, project, OLD_VERSION, basename(project));
      bootstrapScaffoldRepository(project);
      installPackage({
        afterMerge() {},
        cliVersion: OLD_VERSION,
        from: url,
        projectDir: project,
        requested: 'portal',
        templatesDir: templates,
      });
    }

    it('renders the source entry as published at the tag of the new version and keeps the entry', () => {
      createProjectWithPortal();
      commitRepositoryTree(repository, portalTree('v2'), NEW_VERSION);

      const result = upgrade();

      expect(result.status).to.equal('merged');
      expect(fs.readFileSync(join(project, PORTAL_FILE), 'utf8')).to.equal('// portal v2');
      expect(readProjectLockfile(project)).to.deep.equal({
        cliVersion: NEW_VERSION,
        packages: [{ name: 'alpha' }, { name: 'portal', source: url }],
      });
      expect(fs.readFileSync(join(project, 'backend/src/app.module.ts'), 'utf8')).to.contain('PortalModule');
    });

    it('stops before any write, naming the entry, the URL and the tag, when the tag is missing', () => {
      createProjectWithPortal();
      const tip = git(project, 'rev-parse', 'aurora/scaffold');
      const head = git(project, 'rev-parse', 'HEAD');

      expect(() => upgrade()).to.throw(new RegExp(`portal.*${url}.*${NEW_VERSION.replaceAll('.', String.raw`\.`)}`, 's'));

      expect(git(project, 'rev-parse', 'aurora/scaffold')).to.equal(tip);
      expect(git(project, 'rev-parse', 'HEAD')).to.equal(head);
      expect(git(project, 'status', '--porcelain')).to.equal('');
    });

    it('stops before any write when the repository cannot be read', () => {
      createProjectWithPortal();
      fs.rmSync(repository, { force: true, recursive: true });
      const tip = git(project, 'rev-parse', 'aurora/scaffold');
      const head = git(project, 'rev-parse', 'HEAD');

      expect(() => upgrade()).to.throw(new RegExp(`portal.*${url}.*${NEW_VERSION.replaceAll('.', String.raw`\.`)}`, 's'));

      expect(git(project, 'rev-parse', 'aurora/scaffold')).to.equal(tip);
      expect(git(project, 'rev-parse', 'HEAD')).to.equal(head);
    });

    it('refuses a dirty working tree before it fetches any source repository', () => {
      createProjectWithPortal();
      fs.rmSync(repository, { force: true, recursive: true });
      fs.writeFileSync(join(project, ALPHA_FILE), '// uncommitted edit');

      expect(() => upgrade()).to.throw(/[Cc]ommit or stash/);
    });

    it('still refuses a plain entry the CLI does not ship, naming it and changing nothing', () => {
      createInstalledProject();
      const lockfile = fs.readFileSync(join(project, 'aurora.lock.yaml'), 'utf8');
      fs.writeFileSync(join(project, 'aurora.lock.yaml'), lockfile.replace('  - beta\n', '  - beta\n  - production-planning\n'));
      git(project, 'commit', '-qam', 'chore: lock a package the CLI does not ship');
      const tip = git(project, 'rev-parse', 'aurora/scaffold');

      expect(() => upgrade()).to.throw(/"production-planning".*no longer ships.*Install a framework solution from its repository.*Leave a package the CLI no longer ships/s);

      expect(git(project, 'rev-parse', 'aurora/scaffold')).to.equal(tip);
    });
  });

  describe('declared pipeline set', () => {
    const SET = 'pipeline/github/coolify';
    const WORKFLOW_V1 = ['name: deploy', 'a: 1', 'b: 2', 'c: 3', 'd: 4', 'e: 5', 'f: 6', 'g: 7', 'h: 8', ''].join('\n');

    /** The project declares the set in its lockfile and merges its v1 files, as `catalyst pipeline` does. */
    function declarePipeline(): void {
      createInstalledProject();
      writeTree(templates, {
        [`${SET}/.github/workflows/deploy.yml`]: WORKFLOW_V1,
        [`${SET}/backend/Dockerfile`]: 'FROM node:v1\n',
      });
      fs.appendFileSync(join(project, 'aurora.lock.yaml'), 'pipeline: github/coolify\n');
      git(project, 'commit', '-qam', 'chore: declare the pipeline set');
      expect(upgrade({ cliVersion: OLD_VERSION }).status).to.equal('merged');
    }

    it('brings a template fix into a pipeline file the project never changed', () => {
      declarePipeline();
      writeTree(templates, { [`${SET}/backend/Dockerfile`]: 'FROM node:v2\n' });

      expect(upgrade().status).to.equal('merged');

      expect(fs.readFileSync(join(project, 'backend/Dockerfile'), 'utf8')).to.equal('FROM node:v2\n');
      expect(readProjectLockfile(project)?.pipeline).to.equal('github/coolify');
    });

    it('keeps a project edit and a template edit of different hunks of the same file', () => {
      declarePipeline();
      const workflow = join(project, '.github/workflows/deploy.yml');
      fs.writeFileSync(workflow, WORKFLOW_V1.replace('a: 1', 'a: project'));
      git(project, 'commit', '-qam', 'chore: project edit');
      writeTree(templates, { [`${SET}/.github/workflows/deploy.yml`]: WORKFLOW_V1.replace('h: 8', 'h: template') });

      expect(upgrade().status).to.equal('merged');

      expect(fs.readFileSync(workflow, 'utf8')).to.equal(WORKFLOW_V1.replace('a: 1', 'a: project').replace('h: 8', 'h: template'));
    });

    it('renders no pipeline file for a lockfile without the field, even when the project commits a workflow', () => {
      createInstalledProject();
      writeTree(templates, { [`${SET}/.github/workflows/deploy.yml`]: WORKFLOW_V1 });
      writeTree(project, { '.github/workflows/deploy.yml': 'project own\n' });
      git(project, 'add', '-A');
      git(project, 'commit', '-qm', 'chore: own workflow');

      upgrade();

      expect(git(project, 'ls-tree', '-r', '--name-only', 'aurora/scaffold')).to.not.match(/deploy\.yml|Dockerfile/);
      expect(fs.readFileSync(join(project, '.github/workflows/deploy.yml'), 'utf8')).to.equal('project own\n');
    });
  });
});
