/**
 * `installPackageManual` — the manual step of `catalyst add <package>`. Real filesystem; the
 * sidecar root is a tmp tree injected as the third argument, so the test does not depend on which
 * manuals the committed mirror holds.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import type { PackageDefinition } from '../../../src/generator/domain/config.js';

import { PACKAGES } from '../../../src/generator/domain/config.js';
import { installPackageManual } from '../../../src/generator/handlers/add-package.handler.js';

const find = (folder: string): PackageDefinition =>
  PACKAGES.find((p) => p.packageFolder === folder)!;

function writeTree(root: string, files: Record<string, string>): void {
  for (const [relative, content] of Object.entries(files)) {
    const target = join(root, relative);
    fs.mkdirSync(dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }
}

describe('installPackageManual', () => {
  let tempDir: string;
  let sidecarRoot: string;
  let originalCwd: string;

  const manualDir = (bc: string) => join(tempDir, 'cliter', bc, 'manual');

  beforeEach(() => {
    originalCwd = process.cwd();
    // realpath: on macOS the tmp dir is a symlink and process.cwd() reports the resolved path.
    tempDir = fs.realpathSync(fs.mkdtempSync(join(tmpdir(), 'aurora-package-manual-')));
    sidecarRoot = join(tempDir, '.sidecar');
    fs.mkdirSync(sidecarRoot, { recursive: true });
    process.chdir(tempDir);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  it('copies the sidecar of every member into cliter/<bc>/manual/, language folders included', async () => {
    writeTree(sidecarRoot, {
      'iam/en/account.md': 'accounts\n',
      'iam/es/account.md': 'cuentas\n',
      'o-auth/es/client.md': 'clientes\n',
      'tools/es/key-value.md': 'kv\n',
    });

    const message = await installPackageManual(find('identity'), {}, sidecarRoot);

    expect(fs.readFileSync(join(manualDir('iam'), 'es', 'account.md'), 'utf8')).to.equal('cuentas\n');
    expect(fs.readFileSync(join(manualDir('iam'), 'en', 'account.md'), 'utf8')).to.equal('accounts\n');
    expect(fs.readFileSync(join(manualDir('o-auth'), 'es', 'client.md'), 'utf8')).to.equal('clientes\n');
    expect(fs.readFileSync(join(manualDir('tools'), 'es', 'key-value.md'), 'utf8')).to.equal('kv\n');
    expect(message).to.equal(undefined);
  });

  it('creates nothing under cliter/ for a bounded context without a sidecar', async () => {
    writeTree(sidecarRoot, { 'iam/es/account.md': 'cuentas\n' });

    await installPackageManual(find('queue-manager'), {}, sidecarRoot);

    expect(fs.existsSync(join(tempDir, 'cliter'))).to.be.false;
  });

  it('keeps an edited manual file and reports it as skipped without --force', async () => {
    writeTree(sidecarRoot, { 'iam/es/account.md': 'cuentas\n', 'iam/es/role.md': 'roles\n' });
    const edited = join(manualDir('iam'), 'es', 'account.md');
    writeTree(tempDir, { 'cliter/iam/manual/es/account.md': 'local edits\n' });

    const message = await installPackageManual(find('identity'), {}, sidecarRoot);

    expect(fs.readFileSync(edited, 'utf8')).to.equal('local edits\n');
    expect(fs.readFileSync(join(manualDir('iam'), 'es', 'role.md'), 'utf8')).to.equal('roles\n');
    expect(message).to.include('Skipped 1 existing manual file(s)');
  });

  it('overwrites an edited manual file with --force', async () => {
    writeTree(sidecarRoot, { 'iam/es/account.md': 'cuentas\n' });
    writeTree(tempDir, { 'cliter/iam/manual/es/account.md': 'local edits\n' });

    const message = await installPackageManual(find('identity'), { force: true }, sidecarRoot);

    expect(fs.readFileSync(join(manualDir('iam'), 'es', 'account.md'), 'utf8')).to.equal('cuentas\n');
    expect(message).to.equal(undefined);
  });

  it('copies processes.yaml and CONTEXT.md into cliter/<bc>/, not into manual/', async () => {
    writeTree(sidecarRoot, {
      'tools/CONTEXT.md': '# Tools\n',
      'tools/es/key-value.md': 'kv\n',
      'tools/processes.yaml': 'processes: []\n',
    });

    const message = await installPackageManual(find('identity'), {}, sidecarRoot);

    expect(fs.readFileSync(join(tempDir, 'cliter', 'tools', 'processes.yaml'), 'utf8')).to.equal('processes: []\n');
    expect(fs.readFileSync(join(tempDir, 'cliter', 'tools', 'CONTEXT.md'), 'utf8')).to.equal('# Tools\n');
    expect(fs.existsSync(join(manualDir('tools'), 'processes.yaml'))).to.be.false;
    expect(fs.existsSync(join(manualDir('tools'), 'CONTEXT.md'))).to.be.false;
    expect(fs.readFileSync(join(manualDir('tools'), 'es', 'key-value.md'), 'utf8')).to.equal('kv\n');
    expect(message).to.equal(undefined);
  });

  it('installs a bounded context that ships only CONTEXT.md', async () => {
    writeTree(sidecarRoot, { 'iam/CONTEXT.md': '# Iam\n' });

    await installPackageManual(find('identity'), {}, sidecarRoot);

    expect(fs.readFileSync(join(tempDir, 'cliter', 'iam', 'CONTEXT.md'), 'utf8')).to.equal('# Iam\n');
  });

  it('keeps an edited root file, counts it in the same skipped message, and --force overwrites it', async () => {
    writeTree(sidecarRoot, { 'iam/es/account.md': 'cuentas\n', 'iam/processes.yaml': 'shipped\n' });
    writeTree(tempDir, {
      'cliter/iam/manual/es/account.md': 'local edits\n',
      'cliter/iam/processes.yaml': 'local processes\n',
    });

    const message = await installPackageManual(find('identity'), {}, sidecarRoot);

    expect(fs.readFileSync(join(tempDir, 'cliter', 'iam', 'processes.yaml'), 'utf8')).to.equal('local processes\n');
    expect(message).to.include('Skipped 2 existing manual file(s)');

    const forced = await installPackageManual(find('identity'), { force: true }, sidecarRoot);

    expect(fs.readFileSync(join(tempDir, 'cliter', 'iam', 'processes.yaml'), 'utf8')).to.equal('shipped\n');
    expect(forced).to.equal(undefined);
  });

  it('never touches a file the sidecar does not carry, such as a chapter the project wrote', async () => {
    writeTree(sidecarRoot, { 'iam/es/account.md': 'cuentas\n' });
    writeTree(tempDir, { 'cliter/iam/manual/es/notes.md': 'project notes\n' });

    await installPackageManual(find('identity'), { force: true }, sidecarRoot);

    expect(fs.readFileSync(join(manualDir('iam'), 'es', 'notes.md'), 'utf8')).to.equal(
      'project notes\n',
    );
  });
});
