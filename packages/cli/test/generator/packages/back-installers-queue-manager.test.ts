/**
 * Backend `queue-manager` installer against a temp backend workspace. Pinned here: the
 * dependencies it installs, because the scaffold strips them and the shipped code compiles
 * against bullmq 5 and imports `@bull-board/api`.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { IndentationText, Project, QuoteKind } from 'ts-morph';
import { NewLineKind } from 'typescript';

import type { PackageInstallerContext } from '../../../src/generator/packages/package-installer.js';

import { CodeWriter } from '../../../src/generator/engine/code-writer/code-writer.js';
import installQueueManager from '../../../src/generator/packages/installers/queue-manager.js';

const APP_MODULE = `import { Module } from '@nestjs/common';

@Module({
  imports: [],
})
export class AppModule {}
`;

const squash = (text: string) => text.replaceAll(/\s+/g, ' ');

describe('backend installer — queue-manager', () => {
  let root: string;
  let originalCwd: string;
  let backendDir: string;
  let installed: string[];

  function buildContext(): PackageInstallerContext {
    const project = new Project({
      compilerOptions: { allowJs: true, skipLibCheck: true },
      manipulationSettings: {
        indentationText: IndentationText.TwoSpaces,
        newLineKind: NewLineKind.LineFeed,
        quoteKind: QuoteKind.Single,
        usePrefixAndSuffixTextForRename: false,
        useTrailingCommas: false,
      },
      skipAddingFilesFromTsConfig: true,
    });
    return {
      codeWriterFor: (boundedContextName: string) =>
        new CodeWriter({
          aggregateName: '',
          apiDirectory: 'api',
          appDirectory: '@app',
          boundedContextName,
          hasI18n: false,
          moduleName: '',
          moduleNames: '',
          srcDirectory: 'backend/src',
        }),
      cwd: backendDir,
      async exec() {},
      async install(packages: string[]) {
        installed = packages;
      },
      project,
      sourceFile: (...segments: string[]) =>
        project.addSourceFileAtPath(join(backendDir, 'src', ...segments)),
    };
  }

  beforeEach(() => {
    originalCwd = process.cwd();
    root = fs.mkdtempSync(join(tmpdir(), 'aurora-back-queue-manager-'));
    backendDir = join(root, 'backend');
    installed = [];
    fs.mkdirSync(join(backendDir, 'src'), { recursive: true });
    fs.writeFileSync(join(backendDir, 'src', 'app.module.ts'), APP_MODULE, 'utf8');
    fs.writeFileSync(join(backendDir, 'tsconfig.json'), '{}', 'utf8');
    process.chdir(root);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(root, { force: true, recursive: true });
  });

  it('installs bullmq pinned to the reference major, bull-board, the Nest adapter and ioredis', async () => {
    await installQueueManager(buildContext());

    expect(installed).to.have.members([
      '@nestjs/bullmq',
      'bullmq@^5.79.0',
      '@bull-board/api@^8.0.1',
      'ioredis',
    ]);
  });

  it('names the Redis connection variables the backend reads, with their defaults', async () => {
    const banner = squash((await installQueueManager(buildContext())) ?? '');

    expect(banner).to.include('REDIS_HOST');
    expect(banner).to.include('REDIS_PORT');
    expect(banner).to.include('REDIS_PASSWORD');
    expect(banner).to.include('127.0.0.1');
    expect(banner).to.include('6379');
  });
});
