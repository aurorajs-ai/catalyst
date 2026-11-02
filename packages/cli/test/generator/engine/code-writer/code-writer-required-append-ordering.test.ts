/**
 * REQUIRED-APPEND ordering (Judgment Day round 2, findings 1 and 2).
 *
 * The rule the hard stop enforces is "fail loud when the generator ACTUALLY
 * has something to append to an ignored file", NOT "fail loud because the file
 * is an append target". Round 1 wired the assertion at the point each patcher
 * OPENED its target, i.e. BEFORE its own idempotency probe — so a consumer who
 * adopted one of these shared files with `catalyst origin ignore` (a
 * documented, supported action) could no longer generate ANY module of that
 * bounded context, including a module whose entry was already present and
 * byte-correct. The thrown message then lied: it claimed the run "needs to
 * append X" when there was nothing to append.
 *
 * Every REQUIRED-APPEND patcher is pinned here with BOTH halves of the
 * contract, on the SAME fixture:
 *
 *   entry already present + file ignored  ⇒ silent no-op, byte-identical file
 *   entry genuinely missing + file ignored ⇒ hard error naming the file
 *
 * "Already present" is built the way a consumer actually reaches it: run the
 * patcher once on a clean file, THEN add the sentinel. That is precisely the
 * supported flow the round-1 ordering broke.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { ModuleDefinitionSchema } from '../../../../src/generator/domain/model.js';

import { CodeWriter } from '../../../../src/generator/engine/code-writer/code-writer.js';

const IGNORED_MARKER = '// ignored file\n';

interface Sandbox {
  cleanup: () => void;
  root: string;
  srcDir: string;
}

function makeSandbox(): Sandbox {
  const root = fs.mkdtempSync(path.join(tmpdir(), 'code-writer-required-append-'));
  const srcDir = path.join(root, 'src');
  fs.mkdirSync(srcDir, { recursive: true });
  fs.writeFileSync(
    path.join(root, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        module: 'ESNext',
        moduleResolution: 'NodeNext',
        target: 'ES2022',
      },
    }),
    'utf8',
  );

  const originalCwd = process.cwd();
  process.chdir(root);

  return {
    cleanup() {
      process.chdir(originalCwd);
      fs.rmSync(root, { force: true, recursive: true });
    },
    root,
    srcDir,
  };
}

/** A fresh writer per run: `CodeWriter` owns a ts-morph `Project` that caches file contents. */
function makeCodeWriter(srcDir: string): CodeWriter {
  return new CodeWriter({
    aggregateName: 'IamUser',
    apiDirectory: '@api',
    appDirectory: '@app',
    boundedContextName: 'iam',
    hasI18n: false,
    moduleName: 'user',
    moduleNames: 'users',
    srcDirectory: path.relative(process.cwd(), srcDir),
  });
}

function makeSchema(): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamUser',
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 255, name: 'name', nullable: false, type: 'varchar' },
    ],
    boundedContextName: 'iam',
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName: 'user',
    moduleNames: 'users',
  };
}

function writeFileAt(filePath: string, content: string): string {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
  return filePath;
}

function prependSentinel(filePath: string): void {
  fs.writeFileSync(
    filePath,
    IGNORED_MARKER + fs.readFileSync(filePath, 'utf8'),
    'utf8',
  );
}

async function captureError(run: () => Promise<void>): Promise<Error | undefined> {
  try {
    await run();
    return undefined;
  } catch (error) {
    return error as Error;
  }
}

// ─── fixtures ────────────────────────────────────────────────────────────────

const BC_ID = '4a251839-daee-50c9-923c-9ac95e8a149c';

const SEED_WITHOUT_MODULE_BLOCK = `export const boundedContexts = [
  {
    id: '${BC_ID}',
    name: 'Iam',
    root: 'iam',
    sort: 0,
    isActive: true,
  },
];

export const permissions = [
];
`;

const EMPTY_AGGREGATION = `export const auroraDrizzleSchema = {};

export const auroraDrizzleRelations = {};
`;

const EMPTY_FIELD_SCHEMA_REGISTRY = `import { FieldSchema } from '@aurorajs.dev/core-back';

export const auroraFieldSchemas: Record<string, FieldSchema[]> = {};
`;

const PROJECT_COMPOSITION = `import type { FieldSchema } from '@aurorajs.dev/core-back';
import type { ModuleMetadata } from '@nestjs/common';

export const projectModules: NonNullable<ModuleMetadata['imports']> = [];

export const projectDrizzleSchema = {};

export const projectDrizzleRelations = {};

export const projectFieldSchemas: Record<string, FieldSchema[]> = {};
`;

const API_BC_MODULE = `import { SharedModule } from '@aurora/shared.module';
import { Module } from '@nestjs/common';

@Module({
  imports: [
    SharedModule,
  ],
  controllers: [],
  providers: [],
})
export class IamModule {}
`;

const APP_MODULE = `import { Module } from '@nestjs/common';

@Module({
  imports: [],
  controllers: [],
  providers: [],
})
export class AppModule {}
`;

const APP_BC_BARREL = `export const IamHandlers = [];
export const IamServices = [];
export const IamRepositories = [];
`;

// ─── the seven REQUIRED-APPEND patchers ──────────────────────────────────────

interface RequiredAppendCase {
  /** Substring the error must name so the operator can act on it. */
  expectedInError: string;
  /** Creates the target file in its "entry missing" state; returns its path. */
  install: (srcDir: string) => string;
  /** The patcher under test. */
  invoke: (writer: CodeWriter) => Promise<void>;
  name: string;
}

const REQUIRED_APPEND_CASES: RequiredAppendCase[] = [
  {
    expectedInError: 'permission block',
    install: (srcDir) =>
      writeFileAt(
        path.join(srcDir, '@app', 'iam', 'iam.seed.ts'),
        SEED_WITHOUT_MODULE_BLOCK,
      ),
    invoke: (writer) => writer.addSeedPermissions(),
    name: 'addSeedPermissions → <bc>.seed.ts',
  },
  {
    expectedInError: 'Drizzle relations entry',
    // `declareBackSchemaInBcRelations` creates the file from its own skeleton
    // when absent, so "entry missing" is the skeleton with no module property.
    install(srcDir) {
      // `declareBackSchemaInBcRelations` also registers the BC in the developer-owned composition file.
      writeFileAt(path.join(srcDir, 'project.composition.ts'), PROJECT_COMPOSITION);

      return writeFileAt(
        path.join(srcDir, '@app', 'iam', 'iam.relations.ts'),
        `import { defineRelations } from 'drizzle-orm';

export const iamSchema = {
};

export const iamRelations = defineRelations(iamSchema, (r) => ({
}));
`,
      );
    },
    invoke: (writer) => writer.declareBackSchemaInBcRelations(makeSchema()),
    name: 'declareBackSchemaInBcRelations → <bc>.relations.ts',
  },
  {
    expectedInError: 'IamModule',
    install: (srcDir) =>
      writeFileAt(path.join(srcDir, 'project.composition.ts'), PROJECT_COMPOSITION),
    invoke: (writer) => writer.declareBackBoundedContextModuleInProjectComposition(),
    name: 'declareBackBoundedContextModuleInProjectComposition → project.composition.ts',
  },
  {
    expectedInError: 'iamSchema',
    install: (srcDir) =>
      writeFileAt(path.join(srcDir, 'project.composition.ts'), PROJECT_COMPOSITION),
    invoke: (writer) => writer.registerBcInProjectDrizzle('iam'),
    name: 'registerBcInProjectDrizzle → project.composition.ts',
  },
  {
    expectedInError: 'IamUser: IamUserFieldSchema',
    install: (srcDir) =>
      writeFileAt(path.join(srcDir, 'project.composition.ts'), PROJECT_COMPOSITION),
    invoke: (writer) => writer.registerModuleInProjectFieldSchemas(makeSchema()),
    name: 'registerModuleInProjectFieldSchemas → project.composition.ts',
  },
  {
    expectedInError: 'iamSchema',
    install: (srcDir) =>
      writeFileAt(
        path.join(srcDir, '@config', 'drizzle', 'aurora-drizzle-schema.ts'),
        EMPTY_AGGREGATION,
      ),
    invoke: (writer) => writer.registerBcInDrizzleAggregation('iam'),
    name: 'registerBcInDrizzleAggregation → aurora-drizzle-schema.ts',
  },
  {
    expectedInError: 'IamUser: IamUserFieldSchema',
    install: (srcDir) =>
      writeFileAt(
        path.join(srcDir, '@config', 'drizzle', 'aurora-field-schemas.ts'),
        EMPTY_FIELD_SCHEMA_REGISTRY,
      ),
    invoke: (writer) => writer.registerModuleInFieldSchemaRegistry(makeSchema()),
    name: 'registerModuleInFieldSchemaRegistry → aurora-field-schemas.ts',
  },
  {
    expectedInError: 'resolver and controller registration',
    install: (srcDir) =>
      writeFileAt(
        path.join(srcDir, '@api', 'iam', 'iam.module.ts'),
        API_BC_MODULE,
      ),
    invoke: (writer) => writer.declareBackApplicationItemsInModule(),
    name: 'declareBackApplicationItemsInModule → @api/<bc>/<bc>.module.ts',
  },
  {
    expectedInError: 'IamModule',
    install: (srcDir) =>
      writeFileAt(path.join(srcDir, 'app.module.ts'), APP_MODULE),
    invoke: (writer) =>
      writer.declareBackBoundedContextModuleInApplicationModule(),
    name: 'declareBackBoundedContextModuleInApplicationModule → app.module.ts',
  },
  {
    expectedInError: 'handler, service and repository registration',
    install: (srcDir) =>
      writeFileAt(path.join(srcDir, '@app', 'iam', 'index.ts'), APP_BC_BARREL),
    invoke: (writer) => writer.generateBackAppBoundedContextReferences([], []),
    name: 'generateBackAppBoundedContextReferences → @app/<bc>/index.ts',
  },
];

describe('CodeWriter — REQUIRED-APPEND asserts AFTER the idempotency probe', () => {
  let sandbox: Sandbox;

  beforeEach(() => {
    sandbox = makeSandbox();
  });

  afterEach(() => {
    sandbox.cleanup();
  });

  for (const testCase of REQUIRED_APPEND_CASES) {
    it(`${testCase.name}: entry ALREADY PRESENT + ignored ⇒ silent no-op, byte-identical`, async () => {
      const filePath = testCase.install(sandbox.srcDir);

      // 1. one clean run puts the entry in place (no sentinel yet)
      await testCase.invoke(makeCodeWriter(sandbox.srcDir));

      // 2. the consumer adopts the file: `catalyst origin ignore`
      prependSentinel(filePath);
      const adopted = fs.readFileSync(filePath, 'utf8');

      // 3. regenerating the SAME module must find nothing to append
      const error = await captureError(() =>
        testCase.invoke(makeCodeWriter(sandbox.srcDir)),
      );

      expect(error, `must not throw — nothing needs appending: ${error?.message}`).to
        .be.undefined;
      expect(fs.readFileSync(filePath, 'utf8')).to.equal(adopted);
    });

    it(`${testCase.name}: entry MISSING + ignored ⇒ hard error`, async () => {
      const filePath = testCase.install(sandbox.srcDir);
      prependSentinel(filePath);
      const adopted = fs.readFileSync(filePath, 'utf8');

      const error = await captureError(() =>
        testCase.invoke(makeCodeWriter(sandbox.srcDir)),
      );

      expect(error, 'must abort: the module cannot function without the entry').to
        .be.an('Error');
      expect(error!.message).to.contain(filePath);
      expect(error!.message).to.contain('REQUIRED-APPEND');
      expect(error!.message).to.contain(testCase.expectedInError);
      expect(fs.readFileSync(filePath, 'utf8'), 'the ignored file stays untouched').to.equal(
        adopted,
      );
    });
  }
});
