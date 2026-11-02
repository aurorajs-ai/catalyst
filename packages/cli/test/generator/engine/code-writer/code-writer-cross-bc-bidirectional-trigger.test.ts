/**
 * `declareBackSchemaInBcRelations`'s cross-BC bidirectional trigger
 * (design.md D3, tasks.md group 5) — piggybacked on the SAME call site as
 * `registerBcInDrizzleAggregation` (same rationale: fires once per
 * module/pivot with correct BC/module attribution). Exercises the REAL
 * production wiring (`selectRelevantCrossBcCandidates` +
 * `resolveAndUpsertCrossBcRelations`, both called from inside
 * `declareBackSchemaInBcRelations`), simulating "generate module X" as the
 * same three steps `generateBackModule` performs around this call:
 *
 * 1. the module's own `@app/<bc>/<module>/index.ts` barrel already exists
 *    (steps 1-5 of `generateBackModule`, BEFORE `addReferences`/step 6),
 * 2. `declareBackSchemaInBcRelations(schema)` runs (step 6),
 * 3. `saveSchema(schema, cwd)` persists the YAML (step 10, AFTER step 6).
 *
 * Order-independence (5.3/5.4) is verified by running two INDEPENDENT
 * sandboxes with the modules generated in opposite orders and comparing the
 * cross-BC section of the resulting `project.composition.ts` byte-for-byte.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Node, Project, SyntaxKind } from 'ts-morph';

import type { ModuleDefinitionSchema } from '../../../../src/generator/domain/model.js';

import { saveSchema } from '../../../../src/generator/domain/schema-loader.js';
import { CodeWriter } from '../../../../src/generator/engine/code-writer/code-writer.js';
import { SCAFFOLD_BACKEND_PROJECT_COMPOSITION } from '../../../helpers/scaffold-project-composition.js';

interface Sandbox {
  cleanup: () => void;
  root: string;
  srcDir: string;
}

/**
 * `process.cwd()` is GLOBAL process state, so several sandboxes coexisting
 * (5.3/5.4 compare TWO OR MORE independent sandboxes) must never let
 * `cleanup()` restore to a per-sandbox snapshot — a later sandbox's snapshot
 * would be an EARLIER sandbox's (already-deleted) root. Every test restores
 * to this single, real, stable directory instead, via `withSandbox` below.
 */
const REAL_CWD = process.cwd();

function makeSandbox(): Sandbox {
  const root = fs.mkdtempSync(path.join(tmpdir(), 'cross-bc-trigger-'));
  const srcDir = path.join(root, 'src');
  fs.mkdirSync(srcDir, { recursive: true });
  fs.writeFileSync(
    path.join(root, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: { module: 'ESNext', moduleResolution: 'NodeNext', target: 'ES2022' },
    }),
    'utf8',
  );

  fs.writeFileSync(
    path.join(srcDir, 'project.composition.ts'),
    SCAFFOLD_BACKEND_PROJECT_COMPOSITION,
    'utf8',
  );

  return {
    cleanup() {
      fs.rmSync(root, { force: true, recursive: true });
    },
    root,
    srcDir,
  };
}

function readProjectComposition(sandbox: Sandbox): string {
  return fs.readFileSync(path.join(sandbox.srcDir, 'project.composition.ts'), 'utf8');
}

/**
 * The cross-BC part of `project.composition.ts`: the `projectCrossBcRelations` statement and the
 * named overrides of `projectDrizzleRelations`. The module, schema and field-schema registrations
 * around it follow generation order by design, so only this part is compared across orders.
 */
function crossBcSection(content: string): string {
  const sourceFile = new Project({ useInMemoryFileSystem: true }).createSourceFile('p.ts', content);
  const statement = sourceFile.getVariableStatement('projectCrossBcRelations')?.getText() ?? '';
  const overrides = sourceFile
    .getVariableDeclarationOrThrow('projectDrizzleRelations')
    .getInitializerIfKindOrThrow(SyntaxKind.ObjectLiteralExpression)
    .getProperties()
    .filter((property) => Node.isPropertyAssignment(property))
    .map((property) => property.getText());

  return [statement, ...overrides].join('\n');
}

/** Runs `fn` with `process.cwd()` pointed at `sandbox.root`, always restoring to {@link REAL_CWD} afterwards. */
async function withSandbox<T>(sandbox: Sandbox, fn: () => Promise<T>): Promise<T> {
  process.chdir(sandbox.root);
  try {
    return await fn();
  } finally {
    process.chdir(REAL_CWD);
  }
}

/** Simulates `generateBackModule`'s steps 1-5 (own barrel exists), 6 (addReferences), 10 (saveSchema) around the module in question. */
async function generateModule(sandbox: Sandbox, schema: ModuleDefinitionSchema): Promise<void> {
  const bcKebab = schema.boundedContextName;
  const modKebab = schema.moduleName;

  const barrelDir = path.join(sandbox.srcDir, '@app', bcKebab, modKebab);
  fs.mkdirSync(barrelDir, { recursive: true });
  fs.writeFileSync(path.join(barrelDir, 'index.ts'), 'export {};\n', 'utf8');

  const writer = new CodeWriter({
    aggregateName: schema.aggregateName,
    apiDirectory: '@api',
    appDirectory: '@app',
    boundedContextName: bcKebab,
    hasI18n: false,
    moduleName: modKebab,
    moduleNames: schema.moduleNames,
    packageOwnedBoundedContexts: new Map(),
    srcDirectory: path.relative(process.cwd(), sandbox.srcDir),
  });

  await writer.declareBackSchemaInBcRelations(schema);
  saveSchema(schema, sandbox.root);
}

function hubAppSchema(): ModuleDefinitionSchema {
  return {
    aggregateName: 'HubApp',
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      {
        name: 'applicationId',
        nullable: false,
        relationship: {
          aggregateName: 'OAuthApplication',
          avoidConstraint: true,
          field: 'application',
          modulePath: 'o-auth/application',
          type: 'one-to-one',
        },
        type: 'id',
      },
    ],
    boundedContextName: 'hub',
    hasAuditing: false,
    hasOAuth: true,
    hasTenant: false,
    moduleName: 'app',
    moduleNames: 'apps',
  };
}

function oAuthApplicationSchema(): ModuleDefinitionSchema {
  return {
    aggregateName: 'OAuthApplication',
    aggregateProperties: [{ name: 'id', nullable: false, primaryKey: true, type: 'id' }],
    boundedContextName: 'o-auth',
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName: 'application',
    moduleNames: 'applications',
  };
}

/** o-auth/application ALSO points back to hub/app — a fabricated reverse edge purely so the pair is bidirectional for 5.3/5.4. */
function oAuthApplicationSchemaWithReverseEdge(): ModuleDefinitionSchema {
  const schema = oAuthApplicationSchema();
  schema.aggregateProperties = [
    ...schema.aggregateProperties,
    {
      name: 'registeredById',
      nullable: true,
      relationship: {
        aggregateName: 'HubApp',
        avoidConstraint: true,
        field: 'registeredBy',
        modulePath: 'hub/app',
        type: 'many-to-one',
      },
      type: 'id',
    },
  ];
  return schema;
}

function iamAccountSchema(): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamAccount',
    aggregateProperties: [{ name: 'id', nullable: false, primaryKey: true, type: 'id' }],
    boundedContextName: 'iam',
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName: 'account',
    moduleNames: 'accounts',
  };
}

/** hub/app -> iam/account via a SEPARATE owner property, for 5.4's three-BC interleaving. */
function hubAppWithThirdEdge(): ModuleDefinitionSchema {
  const schema = hubAppSchema();
  schema.aggregateProperties = [
    ...schema.aggregateProperties,
    {
      name: 'createdById',
      nullable: true,
      relationship: {
        aggregateName: 'IamAccount',
        avoidConstraint: true,
        field: 'createdBy',
        modulePath: 'iam/account',
        type: 'many-to-one',
      },
      type: 'id',
    },
  ];
  return schema;
}

describe('declareBackSchemaInBcRelations — cross-BC bidirectional trigger (tasks.md group 5)', () => {
  it('generating A (target B absent) writes nothing for A->B; generating B afterwards writes the A->B entry, modifying no other property (5.1)', async () => {
    const sandbox = makeSandbox();
    try {
      await withSandbox(sandbox, async () => {
        await generateModule(sandbox, hubAppSchema());
      });
      const afterA = readProjectComposition(sandbox);
      expect(afterA).to.not.contain('oAuthApplication');
      expect(afterA).to.not.contain('projectCrossBcRelations');

      await withSandbox(sandbox, async () => {
        await generateModule(sandbox, oAuthApplicationSchema());
      });
      const afterB = readProjectComposition(sandbox);
      expect(afterB).to.match(
        /hubApp:\s*\{\s*\n\s*application:\s*r\.one\.oAuthApplication\(\{\s*\n\s*from:\s*r\.hubApp\.applicationId,\s*\n\s*to:\s*r\.oAuthApplication\.id,/,
      );
      // the project registrations are untouched by the cross-BC upsert
      expect(afterB).to.contain('...hubSchema');
      expect(afterB).to.contain('...oAuthSchema');
      expect(afterB).to.contain('...projectCrossBcRelations.hubApp.relations');
    } finally {
      sandbox.cleanup();
    }
  });

  it('order-independence: A-then-B and B-then-A converge to a byte-identical cross-BC section of project.composition.ts (5.3)', async () => {
    const sandboxAB = makeSandbox();
    const sandboxBA = makeSandbox();
    try {
      await withSandbox(sandboxAB, async () => {
        await generateModule(sandboxAB, hubAppSchema());
        await generateModule(sandboxAB, oAuthApplicationSchemaWithReverseEdge());
      });

      await withSandbox(sandboxBA, async () => {
        await generateModule(sandboxBA, oAuthApplicationSchemaWithReverseEdge());
        await generateModule(sandboxBA, hubAppSchema());
      });

      const finalAB = crossBcSection(readProjectComposition(sandboxAB));
      const finalBA = crossBcSection(readProjectComposition(sandboxBA));

      // both directions of the pair actually landed, in BOTH orders —
      // otherwise this test would pass vacuously (nothing to compare).
      expect(finalAB).to.contain('application: r.one.oAuthApplication({');
      expect(finalAB).to.contain('registeredBy: r.one.hubApp({');
      expect(finalBA).to.contain('application: r.one.oAuthApplication({');
      expect(finalBA).to.contain('registeredBy: r.one.hubApp({');

      expect(finalAB).to.equal(finalBA);
    } finally {
      sandboxAB.cleanup();
      sandboxBA.cleanup();
    }
  });

  it('order-independence holds for three bounded contexts interleaved, not just a single pair (5.4)', async () => {
    // hub/app -> o-auth/application (owner), o-auth/application -> hub/app
    // (fabricated reverse edge), AND hub/app -> iam/account via a SEPARATE
    // owner property, so three distinct cross-BC entries are in play across
    // three bounded contexts.
    const orderings: (() => ModuleDefinitionSchema)[][] = [
      [hubAppWithThirdEdge, oAuthApplicationSchemaWithReverseEdge, iamAccountSchema],
      [iamAccountSchema, oAuthApplicationSchemaWithReverseEdge, hubAppWithThirdEdge],
      [oAuthApplicationSchemaWithReverseEdge, hubAppWithThirdEdge, iamAccountSchema],
    ];

    const finals: string[] = [];
    const sandboxes: Sandbox[] = [];
    try {
      for (const ordering of orderings) {
        const sandbox = makeSandbox();
        sandboxes.push(sandbox);
        // eslint-disable-next-line no-await-in-loop
        await withSandbox(sandbox, async () => {
          for (const buildSchema of ordering) {
            // eslint-disable-next-line no-await-in-loop
            await generateModule(sandbox, buildSchema());
          }
        });
        finals.push(crossBcSection(readProjectComposition(sandbox)));
      }

      // all three cross-BC entries landed in EVERY ordering...
      for (const final of finals) {
        expect(final).to.contain('application: r.one.oAuthApplication({');
        expect(final).to.contain('registeredBy: r.one.hubApp({');
        expect(final).to.contain('createdBy: r.one.iamAccount({');
      }

      // ...and every ordering converges to the SAME file.
      expect(finals[1]).to.equal(finals[0]);
      expect(finals[2]).to.equal(finals[0]);
    } finally {
      for (const sandbox of sandboxes) sandbox.cleanup();
    }
  });
});
