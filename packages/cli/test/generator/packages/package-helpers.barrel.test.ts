/**
 * Tests for the additive `ensureBridgesProvidersExports` helper in package-helpers.ts.
 *
 * `@bridges/providers/index.ts` is shared by several packages (identity, tools). Each installer
 * adds only its own `export * from './<file>.js';` lines and must never drop another package's.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import * as os from 'node:os';
import { join } from 'node:path';

import {
  ensureBarrelExports,
  ensureBridgesProvidersExports,
} from '../../../src/generator/packages/package-helpers.js';

const IDENTITY_FILES = [
  'account-loader.bridge',
  'credential-verifier.bridge',
  'iam-client-reader.bridge',
];

const TOOLS_FILES = [
  'tools-custom-field-definition-reader.bridge',
  'tools-custom-field-entity-registrar.bridge',
  'tools-key-value-config.bridge',
  'tools-key-value-seeder.bridge',
];

function createTmpDir(): string {
  return fs.mkdtempSync(join(os.tmpdir(), 'cli-barrel-test-'));
}

function bullmqBarrel(dir: string): string {
  return join(dir, 'src', '@config', 'bullmq', 'index.ts');
}

function barrelPath(dir: string): string {
  return join(dir, 'src', '@bridges', 'providers', 'index.ts');
}

function exportLines(dir: string): string[] {
  return fs
    .readFileSync(barrelPath(dir), 'utf8')
    .split('\n')
    .filter((line) => line.startsWith('export'));
}

describe('package-helpers — ensureBridgesProvidersExports', () => {
  it('creates the barrel, directory included, when it is absent', () => {
    const dir = createTmpDir();

    ensureBridgesProvidersExports(dir, IDENTITY_FILES);

    expect(exportLines(dir)).to.deep.equal(
      IDENTITY_FILES.map((file) => `export * from './${file}.js';`),
    );
  });

  it('adds only the missing lines and keeps the existing ones', () => {
    const dir = createTmpDir();
    fs.mkdirSync(join(dir, 'src', '@bridges', 'providers'), { recursive: true });
    fs.writeFileSync(
      barrelPath(dir),
      "export * from './account-loader.bridge.js';\nexport * from './unrelated.bridge.js';\n",
      'utf8',
    );

    ensureBridgesProvidersExports(dir, IDENTITY_FILES);

    const lines = exportLines(dir);
    expect(lines).to.include("export * from './unrelated.bridge.js';");
    for (const file of IDENTITY_FILES) {
      expect(
        lines.filter((l) => l === `export * from './${file}.js';`),
        `${file} must appear exactly once`,
      ).to.have.length(1);
    }

    expect(lines).to.have.length(IDENTITY_FILES.length + 1);
  });

  it('keeps the tools lines when identity runs after tools', () => {
    const dir = createTmpDir();

    ensureBridgesProvidersExports(dir, TOOLS_FILES);
    ensureBridgesProvidersExports(dir, IDENTITY_FILES);

    const lines = exportLines(dir);
    for (const file of [...TOOLS_FILES, ...IDENTITY_FILES]) {
      expect(lines, `${file} must survive`).to.include(`export * from './${file}.js';`);
    }

    expect(lines).to.have.length(TOOLS_FILES.length + IDENTITY_FILES.length);
  });

  it('is idempotent: a second run leaves the file byte-identical', () => {
    const dir = createTmpDir();

    ensureBridgesProvidersExports(dir, IDENTITY_FILES);
    const firstRun = fs.readFileSync(barrelPath(dir), 'utf8');
    ensureBridgesProvidersExports(dir, IDENTITY_FILES);

    expect(fs.readFileSync(barrelPath(dir), 'utf8')).to.equal(firstRun);
  });

  it('terminates an existing barrel that lacks a trailing newline before appending', () => {
    const dir = createTmpDir();
    fs.mkdirSync(join(dir, 'src', '@bridges', 'providers'), { recursive: true });
    fs.writeFileSync(barrelPath(dir), "export * from './unrelated.bridge.js';", 'utf8');

    ensureBridgesProvidersExports(dir, ['account-loader.bridge']);

    expect(exportLines(dir)).to.deep.equal([
      "export * from './unrelated.bridge.js';",
      "export * from './account-loader.bridge.js';",
    ]);
  });

  describe('ensureBarrelExports', () => {
  const BULLMQ_MODULES = ['sap-queue.constants', 'sap-queue.module'];

  it('creates the barrel, directory included, when it is absent', () => {
    const dir = createTmpDir();

    ensureBarrelExports(bullmqBarrel(dir), BULLMQ_MODULES);

    expect(fs.readFileSync(bullmqBarrel(dir), 'utf8')).to.equal(
      "export * from './sap-queue.constants.js';\nexport * from './sap-queue.module.js';\n",
    );
  });

  it('appends only the missing lines and keeps an `export {};` stub', () => {
    const dir = createTmpDir();
    fs.mkdirSync(join(dir, 'src', '@config', 'bullmq'), { recursive: true });
    fs.writeFileSync(
      bullmqBarrel(dir),
      "export {};\nexport * from './sap-queue.constants.js';\n",
      'utf8',
    );

    ensureBarrelExports(bullmqBarrel(dir), BULLMQ_MODULES);

    expect(fs.readFileSync(bullmqBarrel(dir), 'utf8')).to.equal(
      "export {};\nexport * from './sap-queue.constants.js';\nexport * from './sap-queue.module.js';\n",
    );
  });

  it('is idempotent: a second run leaves the file byte-identical', () => {
    const dir = createTmpDir();

    ensureBarrelExports(bullmqBarrel(dir), BULLMQ_MODULES);
    const firstRun = fs.readFileSync(bullmqBarrel(dir), 'utf8');
    ensureBarrelExports(bullmqBarrel(dir), BULLMQ_MODULES);

    expect(fs.readFileSync(bullmqBarrel(dir), 'utf8')).to.equal(firstRun);
  });

  it('is what ensureBridgesProvidersExports delegates to: both yield the same barrel text', () => {
    const viaProviders = createTmpDir();
    const viaBarrel = createTmpDir();

    ensureBridgesProvidersExports(viaProviders, IDENTITY_FILES);
    ensureBarrelExports(barrelPath(viaBarrel), IDENTITY_FILES);

    expect(fs.readFileSync(barrelPath(viaProviders), 'utf8')).to.equal(
      fs.readFileSync(barrelPath(viaBarrel), 'utf8'),
    );
  });
});
});
