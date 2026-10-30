/**
 * Backend `sap-integration` installer, end to end against a temp backend workspace on top of the
 * wiring `identity` and `queue-manager` leave behind. The helpers have their own suites; what is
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
import installSapIntegration from '../../../src/generator/packages/installers/sap-integration.js';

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

/** The registry exactly as `scripts/packager/backend/queue-manager.mjs` ships it: empty. */
const EMPTY_REGISTRY = `import { Provider } from '@nestjs/common';
import type { QueueRetentionPolicy } from './domain/ports/index.js';
import {
  QUEUE_CONCURRENCY_TOKEN,
  QUEUE_NAMES_TOKEN,
  QUEUE_REGISTRY_AGGREGATOR_TOKEN,
  QUEUE_RETENTION_TOKEN,
} from './domain/ports/index.js';

export const QUEUE_REGISTRY_PROVIDERS: Provider[] = [
  { provide: QUEUE_NAMES_TOKEN, useValue: [] as string[] },
  {
    provide: QUEUE_REGISTRY_AGGREGATOR_TOKEN,
    useFactory: (names: string[]) => [...new Set(names)],
    inject: [QUEUE_NAMES_TOKEN],
  },
  {
    provide: QUEUE_RETENTION_TOKEN,
    useValue: {} satisfies Record<string, QueueRetentionPolicy>,
  },
  {
    provide: QUEUE_CONCURRENCY_TOKEN,
    useValue: {} satisfies Record<string, number>,
  },
];
`;

const squash = (text: string) => text.replaceAll(/\s+/g, ' ');

describe('backend installer — sap-integration', () => {
  let root: string;
  let originalCwd: string;
  let backendDir: string;
  let execCalls: string[];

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
      async install() {},
      project,
      sourceFile: (...segments: string[]) => project.addSourceFileAtPath(src(...segments)),
    };
  }

  beforeEach(() => {
    originalCwd = process.cwd();
    root = fs.mkdtempSync(join(tmpdir(), 'aurora-back-sap-integration-'));
    backendDir = join(root, 'backend');
    execCalls = [];
    write(APP_MODULE, 'app.module.ts');
    write('export {};\n', '@config', 'bullmq', 'index.ts');
    write(EMPTY_REGISTRY, '@app', 'queue-manager', 'queue-registry.providers.ts');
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

  it('registers both queues with their retention and concurrency in the queue-manager registry', async () => {
    await installSapIntegration(buildContext());

    const text = read('@app', 'queue-manager', 'queue-registry.providers.ts');
    expect(text).to.include("from '@config/bullmq/sap-queue.constants.js'");
    const squashed = squash(text);
    expect(squashed).to.match(/useValue: \[\s*SAP_SYNC_QUEUE,\s*SAP_PULL_QUEUE\s*\]/);
    expect(squashed).to.include(
      '[SAP_SYNC_QUEUE]: { completed: SAP_SYNC_COMPLETED_RETENTION, failed: SAP_SYNC_FAILED_RETENTION }',
    );
    expect(squashed).to.include(
      '[SAP_PULL_QUEUE]: { completed: SAP_PULL_COMPLETED_RETENTION, failed: SAP_PULL_FAILED_RETENTION }',
    );
    expect(squashed).to.include(
      '{ [SAP_SYNC_QUEUE]: SAP_SYNC_CONCURRENCY, [SAP_PULL_QUEUE]: SAP_PULL_CONCURRENCY } satisfies Record<string, number>',
    );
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
      ['@app', 'queue-manager', 'queue-registry.providers.ts'],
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
      'src/@app/queue-manager/queue-registry.providers.ts',
      'src/@config/drizzle/aurora-drizzle-schema.ts',
      'src/@config/drizzle/aurora-field-schemas.ts',
    ]) {
      expect(execCalls[0], file).to.include(file);
    }

    expect(execCalls[1]).to.equal('npx ts-node generate-typings');
  });

  describe('banner', () => {
    it('names identity then queue-manager as the packages to install first', async () => {
      const banner = squash(await installSapIntegration(buildContext()));

      expect(banner).to.include('catalyst add identity');
      expect(banner).to.include('catalyst add queue-manager');
      expect(banner.indexOf('catalyst add identity')).to.be.lessThan(
        banner.indexOf('catalyst add queue-manager'),
      );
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
