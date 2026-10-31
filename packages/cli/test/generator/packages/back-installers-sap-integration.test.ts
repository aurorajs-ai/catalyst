/**
 * Backend `sap-integration` installer, end to end against a temp backend workspace on top of the
 * wiring `identity` leaves behind, with and without `queue-manager` installed before it. The helpers have their own suites; what is
 * pinned here is what only this installer decides: which composition-root files it touches, with
 * what, and what it tells the app owner. The package ships no bridge: its ports are consumed by the
 * portal, which wires them.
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
import installSapIntegration from '../../../src/generator/packages/installers/sap-integration.js';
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

const lines = (text: string) => text.split('\n').filter(Boolean).sort();
const squash = (text: string) => text.replaceAll(/\s+/g, ' ');

describe('backend installer — sap-integration', () => {
  let root: string;
  let originalCwd: string;
  let backendDir: string;
  let execCalls: string[];
  let installed: string[][];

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
      async exec(cmd: string, args: string[]) {
        execCalls.push([cmd, ...args].join(' '));
      },
      async install(packages: string[]) {
        installed.push(packages);
      },
      project,
      sourceFile: (...segments: string[]) => project.addSourceFileAtPath(src(...segments)),
    };
  }

  beforeEach(() => {
    originalCwd = process.cwd();
    root = fs.mkdtempSync(join(tmpdir(), 'aurora-back-sap-integration-'));
    backendDir = join(root, 'backend');
    execCalls = [];
    installed = [];
    write(APP_MODULE, 'app.module.ts');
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

  it('declares SapIntegrationModule in app.module.ts', async () => {
    await installSapIntegration(buildContext());

    const text = read('app.module.ts');
    expect(text).to.include(
      "import { SapIntegrationModule } from '@api/sap-integration/sap-integration.module.js'",
    );
    expect(text).to.match(/imports: \[\s*SapIntegrationModule\s*\]/);
  });

  it('appends the two export lines to the @config/bullmq barrel and keeps its stub', async () => {
    await installSapIntegration(buildContext());

    expect(read('@config', 'bullmq', 'index.ts').split('\n').filter(Boolean)).to.deep.equal([
      'export {};',
      "export * from './sap-queue.constants.js';",
      "export * from './sap-queue.module.js';",
    ]);
  });

  it('finishes without a queue-manager tree and creates nothing under it', async () => {
    await installSapIntegration(buildContext());

    expect(fs.existsSync(src('@app', 'queue-manager'))).to.equal(false);
    expect(fs.existsSync(src('@api', 'queue-manager'))).to.equal(false);
  });

  it('installs the BullMQ runtime it imports and neither ioredis nor bull-board', async () => {
    await installSapIntegration(buildContext());

    expect(installed).to.deep.equal([['@nestjs/bullmq', 'bullmq@^6.5.1']]);
    expect(installed).to.deep.equal([[...BULLMQ_RUNTIME_DEPENDENCIES]]);
  });

  it('leaves the same @config/bullmq barrel whether queue-manager is installed before or after it', async () => {
    await installSapIntegration(buildContext());
    await installQueueManager(buildContext());
    const sapFirst = read('@config', 'bullmq', 'index.ts');

    write('export {};\n', '@config', 'bullmq', 'index.ts');
    await installQueueManager(buildContext());
    await installSapIntegration(buildContext());
    const queueManagerFirst = read('@config', 'bullmq', 'index.ts');

    expect(lines(sapFirst)).to.deep.equal(lines(queueManagerFirst));
    expect(lines(sapFirst)).to.deep.equal([
      "export * from './queue-manager-queue.constants.js';",
      "export * from './sap-queue.constants.js';",
      "export * from './sap-queue.module.js';",
      'export {};',
    ]);
  });

  it('registers the BC in both Drizzle aggregators with its five aggregates', async () => {
    await installSapIntegration(buildContext());

    const aggregation = read('@config', 'drizzle', 'aurora-drizzle-schema.ts');
    expect(aggregation).to.match(/\.\.\.sapIntegrationSchema\b/);
    expect(aggregation).to.match(/\.\.\.sapIntegrationRelations\b/);
    expect(aggregation).to.include("from '@app/sap-integration/sap-integration.relations.js'");

    const registry = read('@config', 'drizzle', 'aurora-field-schemas.ts');
    const aggregates = [...registry.matchAll(/^\s*(SapIntegration\w+):/gm)].map((m) => m[1]);
    expect(aggregates).to.have.members([
      'SapIntegrationSapEventLog',
      'SapIntegrationSapPullRecord',
      'SapIntegrationSapPullSource',
      'SapIntegrationSapSyncError',
      'SapIntegrationSapSyncState',
    ]);
    expect(registry).to.include(
      "import { SapIntegrationSapPullSourceFieldSchema } from '@app/sap-integration/sap-pull-source/domain/index.js'",
    );
  });

  it('leaves every touched file byte-identical on a second run', async () => {
    await installSapIntegration(buildContext());
    const files = [
      ['app.module.ts'],
      ['@config', 'bullmq', 'index.ts'],
      ['@config', 'drizzle', 'aurora-drizzle-schema.ts'],
      ['@config', 'drizzle', 'aurora-field-schemas.ts'],
    ];
    const first = files.map((segments) => read(...segments));

    await installSapIntegration(buildContext());

    expect(files.map((segments) => read(...segments))).to.deep.equal(first);
  });

  it('formats the touched files, then regenerates the GraphQL typings last', async () => {
    await installSapIntegration(buildContext());

    expect(execCalls).to.have.length(2);
    expect(execCalls[0]).to.match(/^npx prettier --write /);
    for (const file of [
      'src/app.module.ts',
      'src/@config/bullmq/index.ts',
      'src/@config/drizzle/aurora-drizzle-schema.ts',
      'src/@config/drizzle/aurora-field-schemas.ts',
    ]) {
      expect(execCalls[0], file).to.include(file);
    }

    expect(execCalls[0]).to.not.include('queue-manager');

    expect(execCalls[1]).to.equal('npx ts-node generate-typings');
  });

  describe('banner', () => {
    it('names identity then queue-manager as the packages to install with it', async () => {
      const banner = squash(await installSapIntegration(buildContext()));

      expect(banner).to.include('catalyst add identity');
      expect(banner).to.include('catalyst add queue-manager');
      expect(banner.indexOf('catalyst add identity')).to.be.lessThan(
        banner.indexOf('catalyst add queue-manager'),
      );
    });

    it('frees the position of queue-manager and says the backend fails at boot without it', async () => {
      const banner = squash(await installSapIntegration(buildContext()));

      expect(banner).to.match(/queue-manager may be installed before or after/i);
      expect(banner).to.match(/without it the backend fails at boot/i);
    });

    it('lists the steps the app owner still has to do', async () => {
      const banner = squash(await installSapIntegration(buildContext()));

      expect(banner).to.include('pnpm db:generate --name sap-integration');
      expect(banner).to.include('SAP_CONNECTION_BASE_URL');
      // The permission name of the seed (`sap-integration.seed.ts`), camelCase like every BC.
      expect(banner).to.include('sapIntegration.access');
      expect(banner).to.not.include('sap-integration.access');
      expect(banner).to.match(/IAM panel/);
    });
  });
});
