/**
 * Tests for the scaffold upgrade (`commitScaffold`, `mergeScaffold`, `upgradeScaffold`). Real git
 * repositories in temp dirs; the templates are small fixture trees.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  bootstrapScaffoldRepository,
  renderScaffold,
} from '../../../src/generator/handlers/monorepo.handler.js';
import {
  commitScaffold,
  mergeScaffold,
  upgradeScaffold,
} from '../../../src/generator/handlers/upgrade.handler.js';
import { clearGitIdentityEnv, git, setGitIdentityEnv, writeTree } from './scaffold-fixtures.js';

const APP_MODULE_V1 = ['// header', '', 'imports', '', '', '', '', 'modules: [Core]', '', '// footer'].join('\n');

const TEMPLATES_V1: Record<string, string> = {
  'backend/application/src/@aurora/lib.ts': '// lib v1',
  'backend/application/src/app.module.ts': APP_MODULE_V1,
  'backend/application/src/removed.ts': '// to be removed',
  'frontend/application/src/main.ts': '// front',
  'monorepo/package.json': '{}',
};

describe('catalyst upgrade — scaffold commit and merge', () => {
  let tempDir: string;
  let templates: string;
  let project: string;

  /** A project created from `TEMPLATES_V1` the way `catalyst new` creates it. */
  function createProject(): void {
    writeTree(templates, TEMPLATES_V1);
    renderScaffold(templates, project, '2.1.0');
    bootstrapScaffoldRepository(project);
  }

  function renderInto(dest: string): string {
    renderScaffold(templates, dest, '2.1.0');
    return dest;
  }

  /** Commits the new rendering on aurora/scaffold, as `upgradeScaffold` does before merging. */
  function commitNewScaffold(): void {
    commitScaffold(project, renderInto(join(tempDir, 'render')), '9.9.9');
  }

  beforeEach(() => {
    tempDir =fs.mkdtempSync(join(tmpdir(), 'aurora-upgrade-'));
    templates = join(tempDir, 'templates');
    project = join(tempDir, 'project');
    setGitIdentityEnv();
  });

  afterEach(() => {
    clearGitIdentityEnv();
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  describe('commitScaffold', () => {
    it('adds one commit on aurora/scaffold without touching the checked-out branch or the tree', () => {
      createProject();
      const mainBefore = git(project, 'rev-parse', 'main');
      const scaffoldBefore = git(project, 'rev-parse', 'aurora/scaffold');
      writeTree(templates, { 'backend/application/src/@aurora/lib.ts': '// lib v2' });

      const result = commitScaffold(project, renderInto(join(tempDir, 'render')), '9.9.9');

      expect(result).to.equal('committed');
      expect(git(project, 'rev-list', '--count', 'aurora/scaffold')).to.equal('2');
      expect(git(project, 'rev-parse', 'aurora/scaffold^')).to.equal(scaffoldBefore);
      expect(git(project, 'log', '-1', '--format=%s', 'aurora/scaffold')).to.equal(
        'chore(scaffold): catalyst-cli 9.9.9',
      );
      expect(git(project, 'show', 'aurora/scaffold:backend/src/@aurora/lib.ts')).to.equal('// lib v2');
      expect(git(project, 'rev-parse', 'main')).to.equal(mainBefore);
      expect(git(project, 'branch', '--show-current')).to.equal('main');
      expect(fs.readFileSync(join(project, 'backend/src/@aurora/lib.ts'), 'utf8')).to.equal('// lib v1');
      expect(git(project, 'status', '--porcelain')).to.equal('');
    });

    it('creates no commit when the rendering equals the tip of aurora/scaffold', () => {
      createProject();
      const scaffoldBefore = git(project, 'rev-parse', 'aurora/scaffold');

      const result = commitScaffold(project, renderInto(join(tempDir, 'render')), '9.9.9');

      expect(result).to.equal('up-to-date');
      expect(git(project, 'rev-parse', 'aurora/scaffold')).to.equal(scaffoldBefore);
    });

    it('fails naming aurora/scaffold and creates nothing when the branch is missing', () => {
      createProject();
      git(project, 'branch', '-m', 'aurora/scaffold', 'renamed');
      const refsBefore = git(project, 'for-each-ref');

      expect(() => commitScaffold(project, renderInto(join(tempDir, 'render')), '9.9.9')).to.throw(
        /aurora\/scaffold.*not found/,
      );
      expect(git(project, 'for-each-ref')).to.equal(refsBefore);
    });
  });

  describe('mergeScaffold', () => {
    it('gives an untouched file the new scaffold content', () => {
      createProject();
      writeTree(templates, { 'backend/application/src/@aurora/lib.ts': '// lib v2' });
      commitNewScaffold();

      const conflicts = mergeScaffold(project);

      expect(conflicts).to.deep.equal([]);
      expect(fs.readFileSync(join(project, 'backend/src/@aurora/lib.ts'), 'utf8')).to.equal('// lib v2');
    });

    it('keeps the project declarations and gains the scaffold change in another hunk', () => {
      createProject();
      const projectEdit = APP_MODULE_V1.replace('modules: [Core]', 'modules: [Core, Custom]');
      fs.writeFileSync(join(project, 'backend/src/app.module.ts'), projectEdit);
      git(project, 'commit', '-am', 'feat: declare Custom');
      writeTree(templates, {
        'backend/application/src/app.module.ts': APP_MODULE_V1.replace('// header', '// header v2'),
      });
      commitNewScaffold();

      const conflicts = mergeScaffold(project);

      expect(conflicts).to.deep.equal([]);
      const merged = fs.readFileSync(join(project, 'backend/src/app.module.ts'), 'utf8');
      expect(merged).to.contain('modules: [Core, Custom]');
      expect(merged).to.contain('// header v2');
    });

    it('deletes a file the scaffold removed and the project never touched', () => {
      createProject();
      fs.rmSync(join(templates, 'backend/application/src/removed.ts'));
      commitNewScaffold();

      mergeScaffold(project);

      expect(fs.existsSync(join(project, 'backend/src/removed.ts'))).to.equal(false);
    });

    it('stops on same-line edits: lists the conflicted paths and keeps the merge in progress', () => {
      createProject();
      fs.writeFileSync(join(project, 'backend/src/@aurora/lib.ts'), '// lib project');
      git(project, 'commit', '-am', 'feat: customize lib');
      writeTree(templates, { 'backend/application/src/@aurora/lib.ts': '// lib v2' });
      commitNewScaffold();

      const conflicts = mergeScaffold(project);

      expect(conflicts).to.deep.equal(['backend/src/@aurora/lib.ts']);
      expect(fs.existsSync(join(project, '.git', 'MERGE_HEAD'))).to.equal(true);
      expect(fs.readFileSync(join(project, 'backend/src/@aurora/lib.ts'), 'utf8')).to.contain('<<<<<<<');
    });
  });

  describe('upgradeScaffold', () => {
    it('renders, commits and merges a newer scaffold, then reports it', () => {
      createProject();
      writeTree(templates, { 'backend/application/src/@aurora/lib.ts': '// lib v2' });

      const result = upgradeScaffold(project, templates, '9.9.9');

      expect(result).to.deep.equal({ conflicts: [], status: 'merged' });
      expect(fs.readFileSync(join(project, 'backend/src/@aurora/lib.ts'), 'utf8')).to.equal('// lib v2');
      expect(git(project, 'merge-base', '--is-ancestor', 'aurora/scaffold', 'main')).to.equal('');
    });

    it('reports up-to-date and runs no merge when the scaffold has not changed', () => {
      createProject();
      const mainBefore = git(project, 'rev-parse', 'main');

      const result = upgradeScaffold(project, templates, '2.1.0');

      expect(result).to.deep.equal({ conflicts: [], status: 'up-to-date' });
      expect(git(project, 'rev-parse', 'main')).to.equal(mainBefore);
    });

    it('reports the conflicted paths', () => {
      createProject();
      fs.writeFileSync(join(project, 'backend/src/@aurora/lib.ts'), '// lib project');
      git(project, 'commit', '-am', 'feat: customize lib');
      writeTree(templates, { 'backend/application/src/@aurora/lib.ts': '// lib v2' });

      const result = upgradeScaffold(project, templates, '9.9.9');

      expect(result).to.deep.equal({ conflicts: ['backend/src/@aurora/lib.ts'], status: 'conflicts' });
    });

    it('merges again after an aborted merge, without a second scaffold commit', () => {
      createProject();
      fs.writeFileSync(join(project, 'backend/src/@aurora/lib.ts'), '// lib project');
      git(project, 'commit', '-am', 'feat: customize lib');
      writeTree(templates, { 'backend/application/src/@aurora/lib.ts': '// lib v2' });
      upgradeScaffold(project, templates, '9.9.9');
      git(project, 'merge', '--abort');
      const scaffoldCommits = git(project, 'rev-list', '--count', 'aurora/scaffold');

      const result = upgradeScaffold(project, templates, '9.9.9');

      expect(result).to.deep.equal({ conflicts: ['backend/src/@aurora/lib.ts'], status: 'conflicts' });
      expect(git(project, 'rev-list', '--count', 'aurora/scaffold')).to.equal(scaffoldCommits);
    });
  });
});
