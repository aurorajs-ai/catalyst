/**
 * The mobile choice recorded in the lockfile must survive every render of an installed project:
 * a render without `mobile/` makes the vendor-branch merge delete the files the project never
 * touched. Real git repositories in temp dirs; the templates are small fixture trees.
 * `catalyst pipeline` is covered in test/commands/pipeline.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { PostMergeSteps } from '../../../src/generator/handlers/post-merge.handler.ts';

import { readProjectLockfile } from '../../../src/generator/domain/project-lockfile-io.ts';
import { installPackage } from '../../../src/generator/handlers/install-package.handler.ts';
import { bootstrapScaffoldRepository, renderScaffold } from '../../../src/generator/handlers/monorepo.handler.ts';
import { upgradeProject } from '../../../src/generator/handlers/upgrade.handler.ts';
import {
  clearGitIdentityEnv,
  git,
  MOBILE_TEMPLATE_FIXTURE,
  setGitIdentityEnv,
  writeTree,
} from './scaffold-fixtures.ts';

const OLD_VERSION = '2.1.0';
const NEW_VERSION = '2.2.0';
const MOBILE = { id: 'com.avvale.orion', name: 'Orion' };

const NO_STEPS: PostMergeSteps = {
  installDependencies() {},
  regenerateBusinessRulesIndex() {},
  regenerateGraphqlTypes() {},
};

const TEMPLATES: Record<string, string> = {
  'backend/application/package.json': '{\n  "dependencies": {},\n  "name": "back"\n}\n',
  'backend/application/src/main.ts': '// back',
  'backend/packages/alpha/package.yaml':
    'name: alpha\nlabel: Alpha\nkind: framework\nbackend:\n  paths: [src/@app/alpha]\n',
  'backend/packages/alpha/src/@app/alpha/alpha.ts': '// alpha',
  'frontend/application/package.json': '{\n  "dependencies": {},\n  "name": "front"\n}\n',
  'frontend/application/src/main.ts': '// front',
  'monorepo/package.json': '{"name":"base"}',
  ...MOBILE_TEMPLATE_FIXTURE,
};

describe('mobile application in the renders of an installed project', () => {
  let tempDir: string;
  let templates: string;
  let project: string;

  const read = (file: string): string => fs.readFileSync(join(project, file), 'utf8');
  const tracked = (): string[] => git(project, 'ls-files').split('\n');
  const scaffoldFiles = (): string[] => git(project, 'ls-tree', '-r', '--name-only', 'aurora/scaffold').split('\n');

  function createProject(mobile?: typeof MOBILE): void {
    writeTree(templates, TEMPLATES);
    renderScaffold(templates, project, OLD_VERSION, 'project', mobile === undefined ? {} : { mobile });
    bootstrapScaffoldRepository(project);
  }

  const upgrade = () =>
    upgradeProject({ cliVersion: NEW_VERSION, postMergeSteps: NO_STEPS, projectDir: project, templatesDir: templates });

  const add = () =>
    installPackage({
      afterMerge() {},
      cliVersion: OLD_VERSION,
      postMergeSteps: NO_STEPS,
      projectDir: project,
      requested: 'alpha',
      templatesDir: templates,
    });

  beforeEach(() => {
    tempDir = fs.mkdtempSync(join(tmpdir(), 'aurora-mobile-renders-'));
    templates = join(tempDir, 'templates');
    project = join(tempDir, 'project');
    setGitIdentityEnv();
  });

  afterEach(() => {
    clearGitIdentityEnv();
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  describe('catalyst upgrade', () => {
    it('keeps every untouched mobile file and the declared identity', () => {
      createProject(MOBILE);
      const before = tracked().filter((file) => file.startsWith('mobile/'));

      expect(upgrade().status).to.equal('merged');

      expect(tracked().filter((file) => file.startsWith('mobile/'))).to.deep.equal(before);
      expect(before.length).to.be.greaterThan(5);
      expect(read('mobile/capacitor.config.ts')).to.equal(`appId: '${MOBILE.id}',\nappName: 'Orion',\n`);
      expect(read('package.json')).to.equal('{"name":"with-mobile"}');
      expect(readProjectLockfile(project)).to.deep.equal({ cliVersion: NEW_VERSION, mobile: MOBILE, packages: [] });
    });

    it('delivers a change of the mobile template, with the identity of the project', () => {
      createProject(MOBILE);
      writeTree(templates, {
        'mobile/application/src/main.ts': '// mobile v2',
        'mobile/application/src/index.html': '<title>__MOBILE_APP_NAME__</title><!-- v2 -->\n',
      });

      expect(upgrade().status).to.equal('merged');

      expect(read('mobile/src/main.ts')).to.equal('// mobile v2');
      expect(read('mobile/src/index.html')).to.equal('<title>Orion</title><!-- v2 -->\n');
    });

    it('keeps the processes the project registered', () => {
      const registration = 'mobile/src/app/processes/project-processes.ts';
      const template = 'mobile/application/src/app/processes/project-processes.ts';
      writeTree(templates, { [template]: 'export const projectProcesses = [];\n' });
      createProject(MOBILE);
      writeTree(project, { [registration]: 'export const projectProcesses = [picking];\n' });
      git(project, 'commit', '-qam', 'feat: register picking');
      writeTree(templates, { 'mobile/application/src/main.ts': '// mobile v2' });

      expect(upgrade().status).to.equal('merged');

      expect(read('mobile/src/main.ts')).to.equal('// mobile v2');
      expect(read(registration)).to.equal('export const projectProcesses = [picking];\n');
    });

    it('does not rename the application when the project folder was renamed', () => {
      createProject({ id: MOBILE.id, name: 'project' });
      const renamed = join(tempDir, 'another-name');
      fs.renameSync(project, renamed);
      project = renamed;

      writeTree(templates, { 'mobile/application/src/main.ts': '// mobile v2' });

      expect(upgrade().status).to.equal('merged');

      expect(read('mobile/src/main.ts')).to.equal('// mobile v2');
      expect(read('mobile/capacitor.config.ts')).to.contain("appName: 'project'");
      expect(readProjectLockfile(project)?.mobile).to.deep.equal({ id: MOBILE.id, name: 'project' });
    });

    it('adds no mobile file to a project whose lockfile has no mobile field', () => {
      createProject();

      expect(upgrade().status).to.equal('merged');

      expect(scaffoldFiles().filter((file) => file.includes('mobile'))).to.deep.equal([]);
      expect(fs.existsSync(join(project, 'mobile'))).to.equal(false);
      expect(read('package.json')).to.equal('{"name":"base"}');
      expect(readProjectLockfile(project)).to.not.have.property('mobile');
    });

    it('leaves a mobile folder of the project untouched when the lockfile has no mobile field', () => {
      createProject();
      writeTree(project, { 'mobile/own.ts': '// project owned\n' });
      git(project, 'add', '-A');
      git(project, 'commit', '-qm', 'feat: own mobile folder');

      upgrade();

      expect(read('mobile/own.ts')).to.equal('// project owned\n');
      expect(scaffoldFiles().filter((file) => file.startsWith('mobile/'))).to.deep.equal([]);
      expect(git(project, 'status', '--porcelain')).to.equal('');
    });
  });

  describe('catalyst add', () => {
    it('keeps every untouched mobile file and the declared identity when it installs a package', () => {
      createProject(MOBILE);
      const before = tracked().filter((file) => file.startsWith('mobile/'));

      expect(add().status).to.equal('merged');

      expect(tracked().filter((file) => file.startsWith('mobile/'))).to.deep.equal(before);
      expect(read('mobile/capacitor.config.ts')).to.equal(`appId: '${MOBILE.id}',\nappName: 'Orion',\n`);
      expect(readProjectLockfile(project)).to.deep.equal({ cliVersion: OLD_VERSION, mobile: MOBILE, packages: [{ name: 'alpha' }] });
    });

    it('adds no mobile file to a project without the field and leaves its own mobile folder alone', () => {
      createProject();
      writeTree(project, { 'mobile/own.ts': '// project owned\n' });
      git(project, 'add', '-A');
      git(project, 'commit', '-qm', 'feat: own mobile folder');

      expect(add().status).to.equal('merged');

      expect(read('mobile/own.ts')).to.equal('// project owned\n');
      expect(scaffoldFiles().filter((file) => file.startsWith('mobile/'))).to.deep.equal([]);
      expect(readProjectLockfile(project)).to.not.have.property('mobile');
    });
  });
});
