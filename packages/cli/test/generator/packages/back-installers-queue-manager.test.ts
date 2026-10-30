/**
 * Backend `queue-manager` installer against a temp backend workspace. Pinned here: the
 * dependencies it installs, because the scaffold strips them and the shipped code compiles
 * against bullmq 6 and imports `@bull-board/api`; the `@config/bullmq` barrel line its load sweep
 * imports from; and the Drizzle registration of its one aggregate, `queue-load-snapshot`.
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
import { BULLMQ_RUNTIME_DEPENDENCIES } from '../../../src/generator/packages/package-helpers.js';

const APP_MODULE = `import { Module } from '@nestjs/common';

@Module({
  imports: [],
})
export class AppModule {}
`;

const AGGREGATION = `import { defineRelationsPart } from 'drizzle-orm';

export const auroraDrizzleSchema = {
};

const crossBcRelations = defineRelationsPart(auroraDrizzleSchema, (r) => ({
}));

export const auroraDrizzleRelations = {
};
`;

const FIELD_SCHEMAS = `import { FieldSchema } from '@aurorajs.dev/core-back';

export const auroraFieldSchemas: Record<string, FieldSchema[]> = {
};
`;

const squash = (text: string) => text.replaceAll(/\s+/g, ' ');

describe('backend installer — queue-manager', () => {
  let root: string;
  let originalCwd: string;
  let backendDir: string;
  let installed: string[];

  const src = (...segments: string[]) => join(backendDir, 'src', ...segments);
  const read = (...segments: string[]) => fs.readFileSync(src(...segments), 'utf8');

  function write(content: string, ...segments: string[]): void {
    fs.mkdirSync(join(src(...segments), '..'), { recursive: true });
    fs.writeFileSync(src(...segments), content, 'utf8');
  }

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
    write(APP_MODULE, 'app.module.ts');
    // The scaffold's barrel: `scripts/packager/backend/application.mjs` writes it empty.
    write('export {};\n', '@config', 'bullmq', 'index.ts');
    write(AGGREGATION, '@config', 'drizzle', 'aurora-drizzle-schema.ts');
    write(FIELD_SCHEMAS, '@config', 'drizzle', 'aurora-field-schemas.ts');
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
      ...BULLMQ_RUNTIME_DEPENDENCIES,
      '@bull-board/api@~9.9.0',
      'ioredis',
    ]);
    expect(installed).to.include.members(['@nestjs/bullmq', 'bullmq@^6.5.1']);
  });

  it('exports the load-sweep queue constants from the @config/bullmq barrel', async () => {
    await installQueueManager(buildContext());

    expect(read('@config', 'bullmq', 'index.ts').split('\n').filter(Boolean)).to.deep.equal([
      'export {};',
      "export * from './queue-manager-queue.constants.js';",
    ]);
  });

  it('registers the BC and its queue-load-snapshot aggregate in both Drizzle aggregators', async () => {
    await installQueueManager(buildContext());

    const aggregation = read('@config', 'drizzle', 'aurora-drizzle-schema.ts');
    expect(aggregation).to.match(/\.\.\.queueManagerSchema\b/);
    expect(aggregation).to.match(/\.\.\.queueManagerRelations\b/);
    expect(aggregation).to.include("from '@app/queue-manager/queue-manager.relations.js'");

    const registry = read('@config', 'drizzle', 'aurora-field-schemas.ts');
    expect([...registry.matchAll(/^\s*(QueueManager\w+):/gm)].map((m) => m[1])).to.deep.equal([
      'QueueManagerQueueLoadSnapshot',
    ]);
  });

  it('leaves the barrel and the Drizzle aggregators byte-identical on a second run', async () => {
    await installQueueManager(buildContext());
    const files = [
      ['@config', 'bullmq', 'index.ts'],
      ['@config', 'drizzle', 'aurora-drizzle-schema.ts'],
      ['@config', 'drizzle', 'aurora-field-schemas.ts'],
    ];
    const first = files.map((segments) => read(...segments));

    await installQueueManager(buildContext());

    expect(files.map((segments) => read(...segments))).to.deep.equal(first);
  });

  it('tells the app owner to generate the migration of its table', async () => {
    const banner = squash((await installQueueManager(buildContext())) ?? '');

    expect(banner).to.include('pnpm db:generate --name queue-manager');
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
