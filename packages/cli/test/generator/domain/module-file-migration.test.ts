/**
 * Module-file migration. Sample lines are quoted strings, never multi-line template literals: the
 * monorepo runs this same migration over its own tracked files, and no line of this file may match
 * the anchored shapes it rewrites.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  defaultGitRunner,
  migrateModuleFiles,
  type ModuleMigrationGitRunner,
  nextLockIntegrity,
  rewriteModuleSourceLines,
} from '../../../src/generator/domain/module-file-migration.js';
import { sha1 } from '../../../src/generator/engine/lock-file.js';
import {
  clearGitIdentityEnv,
  git,
  setGitIdentityEnv,
  writeTree,
} from '../handlers/scaffold-fixtures.js';

const OLD_YAML = 'cliter/iam/account.aurora.yaml';
const NEW_YAML = 'cliter/iam/account.module.yaml';
const lines = (...rows: string[]): string => rows.join('\n');
const header = (yaml: string): string => lines('/**', ' * @source ' + yaml, ' */', 'export {};', '');
const lockJson = (entries: Array<{ integrity: string; path: string }>): string =>
  JSON.stringify({ files: entries, version: 1 }, null, 2);

describe('module-file-migration', () => {
describe('rewriteModuleSourceLines', () => {
  it('rewrites the star-prefixed @source line', () => {
    expect(rewriteModuleSourceLines(' * @source ' + OLD_YAML)).to.equal(' * @source ' + NEW_YAML);
  });

  it('rewrites the hash-prefixed @source line', () => {
    expect(rewriteModuleSourceLines('# @source ' + OLD_YAML)).to.equal('# @source ' + NEW_YAML);
  });

  it('rewrites the field-schema doc line', () => {
    const before = ' * Field schema for IamAccount, derived from ' + OLD_YAML + '.';
    const after = ' * Field schema for IamAccount, derived from ' + NEW_YAML + '.';
    expect(rewriteModuleSourceLines(before)).to.equal(after);
  });

  it('leaves a hand-written comment naming the old file untouched', () => {
    const content = lines('// see ' + OLD_YAML, ' * see ' + OLD_YAML, 'const a = "' + OLD_YAML + '";');
    expect(rewriteModuleSourceLines(content)).to.equal(content);
  });

  it('leaves the line-range variant untouched', () => {
    const content = ' * @source ' + OLD_YAML + ':82-108';
    expect(rewriteModuleSourceLines(content)).to.equal(content);
  });

  it('changes only the matching lines and keeps CRLF and the rest byte-identical', () => {
    const before = lines(' * @source ' + OLD_YAML + '\r', 'keep   me', '', ' * @source ' + OLD_YAML, '');
    const after = lines(' * @source ' + NEW_YAML + '\r', 'keep   me', '', ' * @source ' + NEW_YAML, '');
    expect(rewriteModuleSourceLines(before)).to.equal(after);
  });
});

describe('nextLockIntegrity', () => {
  const before = 'before';
  const after = 'after';

  it('returns the new hash when the stored one matched the content before the rewrite', () => {
    expect(nextLockIntegrity(`sha1:${sha1(before)}`, before, after)).to.equal(`sha1:${sha1(after)}`);
  });

  it('returns the stored value unchanged when the file was modified', () => {
    expect(nextLockIntegrity('sha1:deadbeef', before, after)).to.equal('sha1:deadbeef');
  });
});

describe('migrateModuleFiles', () => {
  let project: string;
  const GENERATED = 'backend/src/@app/iam/account/account.ts';
  const MODIFIED = 'backend/src/@app/iam/account/account.edited.ts';
  const LOCK = 'cliter/iam/.locks/back/account.lock.json';
  const ZERO_HASH = 'sha1:0000000000000000000000000000000000000000';

  const run = () => migrateModuleFiles({ git: defaultGitRunner, projectDir: project });
  const commitAll = (): void => {
    git(project, 'add', '-A');
    git(project, 'commit', '-qm', 'chore: seed');
  };

  beforeEach(() => {
    setGitIdentityEnv();
    project = fs.mkdtempSync(join(tmpdir(), 'aurora-module-migration-'));
    git(project, 'init', '-q');
    writeTree(project, {
      [GENERATED]: header(OLD_YAML),
      [LOCK]: lockJson([
        { integrity: `sha1:${sha1(header(OLD_YAML))}`, path: GENERATED },
        { integrity: ZERO_HASH, path: MODIFIED },
      ]),
      [MODIFIED]: header(OLD_YAML) + '// edited by hand\n',
      [OLD_YAML]: 'name: account\n',
    });
  });

  afterEach(() => {
    clearGitIdentityEnv();
    fs.rmSync(project, { force: true, recursive: true });
  });

  it('renames the module file through git, recorded as a rename', () => {
    commitAll();

    const result = run();

    expect(result.renamed).to.deep.equal([NEW_YAML]);
    expect(fs.existsSync(join(project, OLD_YAML))).to.equal(false);
    expect(fs.readFileSync(join(project, NEW_YAML), 'utf8')).to.equal('name: account\n');
    expect(git(project, 'diff', '--cached', '--name-status', '-M')).to.contain(
      `R100\t${OLD_YAML}\t${NEW_YAML}`,
    );
  });

  it('rewrites the header of a tracked generated file', () => {
    commitAll();

    const result = run();

    expect(fs.readFileSync(join(project, GENERATED), 'utf8')).to.equal(header(NEW_YAML));
    expect(result.rewritten).to.include(GENERATED);
  });

  it('updates the lock integrity of an unmodified file and keeps it for a modified one', () => {
    commitAll();

    const result = run();
    const lock = JSON.parse(fs.readFileSync(join(project, LOCK), 'utf8'));

    expect(lock.files).to.deep.equal([
      { integrity: `sha1:${sha1(header(NEW_YAML))}`, path: GENERATED },
      { integrity: ZERO_HASH, path: MODIFIED },
    ]);
    expect(result.locksUpdated).to.deep.equal([LOCK]);
  });

  it('writes the lock back in the saveLockFiles shape, with only integrity strings differing', () => {
    commitAll();
    const before = fs.readFileSync(join(project, LOCK), 'utf8');

    run();

    const after = fs.readFileSync(join(project, LOCK), 'utf8');
    const integrity = /"integrity": "sha1:[0-9a-f]{40}"/g;
    expect(after).to.not.equal(before);
    expect(after.replaceAll(integrity, 'I')).to.equal(before.replaceAll(integrity, 'I'));
  });

  it('stages its changes and never stages untracked files', () => {
    commitAll();
    writeTree(project, { 'notes.txt': header(OLD_YAML) });

    run();

    const staged = git(project, 'diff', '--cached', '--name-only').split('\n');
    expect(staged).to.include.members([GENERATED, LOCK, NEW_YAML]);
    expect(staged).to.not.include('notes.txt');
    expect(git(project, 'status', '--porcelain')).to.contain('?? notes.txt');
    expect(fs.readFileSync(join(project, 'notes.txt'), 'utf8')).to.equal(header(OLD_YAML));
  });

  it('returns an empty result and changes nothing on an already-migrated tree', () => {
    commitAll();
    run();
    git(project, 'commit', '-qm', 'chore: migrate');

    const result = run();

    expect(result).to.deep.equal({ locksUpdated: [], renamed: [], rewritten: [] });
    expect(git(project, 'status', '--porcelain')).to.equal('');
  });

  it('a rerun catches a later-arriving YAML and old headers of an already-renamed module', () => {
    commitAll();
    run();
    git(project, 'commit', '-qm', 'chore: migrate');
    const late = 'backend/src/@app/iam/account/late.ts';
    writeTree(project, {
      'cliter/iam/role.aurora.yaml': 'name: role\n',
      [late]: header(OLD_YAML),
    });
    commitAll();

    const result = run();

    expect(result.renamed).to.deep.equal(['cliter/iam/role.module.yaml']);
    expect(result.rewritten).to.deep.equal([late]);
    expect(fs.readFileSync(join(project, late), 'utf8')).to.equal(header(NEW_YAML));
  });

  it('throws naming both paths, before any change, when both names exist for one module', () => {
    writeTree(project, { [NEW_YAML]: 'name: account\n' });
    commitAll();

    let message = '';
    try {
      run();
    } catch (error) {
      message = (error as Error).message;
    }

    expect(message).to.contain(OLD_YAML).and.to.contain(NEW_YAML);
    expect(fs.existsSync(join(project, OLD_YAML))).to.equal(true);
    expect(fs.readFileSync(join(project, GENERATED), 'utf8')).to.equal(header(OLD_YAML));
    expect(git(project, 'status', '--porcelain')).to.equal('');
  });

  it('renames an untracked module file on disk, unstaged, and leaves no rename half-done', () => {
    writeTree(project, { 'cliter/iam/aaa.aurora.yaml': 'name: aaa\n' });
    git(project, 'add', '--', OLD_YAML, GENERATED, LOCK, MODIFIED);
    git(project, 'commit', '-qm', 'chore: seed');

    const result = run();

    expect(result.renamed).to.have.members([NEW_YAML, 'cliter/iam/aaa.module.yaml']);
    expect(fs.existsSync(join(project, 'cliter/iam/aaa.aurora.yaml'))).to.equal(false);
    expect(fs.readFileSync(join(project, 'cliter/iam/aaa.module.yaml'), 'utf8')).to.equal('name: aaa\n');
    expect(git(project, 'diff', '--cached', '--name-only')).to.not.contain('aaa');
    expect(git(project, 'status', '--porcelain')).to.contain('?? cliter/iam/aaa.module.yaml');
    expect(git(project, 'diff', '--cached', '--name-status', '-M')).to.contain(
      `R100\t${OLD_YAML}\t${NEW_YAML}`,
    );
  });

  it('rewrites the header of a tracked file with CRLF line endings', () => {
    const crlf = 'backend/src/@app/iam/account/crlf.ts';
    const content = ['/**', ' * @source ' + OLD_YAML, ' */', 'export {};', ''].join('\r\n');
    writeTree(project, { [crlf]: content });
    commitAll();

    const result = run();

    expect(result.rewritten).to.include(crlf);
    expect(fs.readFileSync(join(project, crlf), 'utf8')).to.equal(content.replace(OLD_YAML, NEW_YAML));
  });

  it('rewrites headers even when git is configured to color grep output', () => {
    git(project, 'config', 'color.grep', 'always');
    commitAll();

    const result = run();

    expect(result.rewritten).to.include(GENERATED);
    expect(fs.readFileSync(join(project, GENERATED), 'utf8')).to.equal(header(NEW_YAML));
  });

  it('throws on a malformed lock before any rename or rewrite', () => {
    writeTree(project, { 'cliter/iam/.locks/back/broken.lock.json': '{ not json' });
    commitAll();

    expect(() => run()).to.throw();
    expect(fs.existsSync(join(project, OLD_YAML))).to.equal(true);
    expect(fs.readFileSync(join(project, GENERATED), 'utf8')).to.equal(header(OLD_YAML));
    expect(git(project, 'status', '--porcelain')).to.equal('');
  });

  it('stages a large rewrite in several git calls, so the argument list never overflows', () => {
    const many: Record<string, string> = {};
    for (let index = 0; index < 1200; index++) {
      many[`backend/src/generated/file-${index}.ts`] = header(OLD_YAML);
    }

    writeTree(project, many);
    commitAll();
    const addSizes: number[] = [];
    const recording: ModuleMigrationGitRunner = (cwd, args) => {
      if (args[0] === 'add') addSizes.push(args.length - 2);
      return defaultGitRunner(cwd, args);
    };

    const result = migrateModuleFiles({ git: recording, projectDir: project });

    expect(result.rewritten).to.have.length(1202);
    expect(addSizes.length).to.be.greaterThan(1);
    expect(Math.max(...addSizes)).to.be.at.most(500);
    expect(git(project, 'status', '--porcelain')).to.not.match(/^.M /m);
  });
});
});
