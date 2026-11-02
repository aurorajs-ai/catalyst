/**
 * CodeWriter.registerBcInDrizzleAggregation — auto-registers a bounded
 * context into the backend Drizzle schema/relations aggregation file
 * `src/@config/drizzle/aurora-drizzle-schema.ts` (auto-register-bc-drizzle-schema,
 * design.md D1–D5).
 *
 * Mirrors the sandbox/fixture style of `code-writer-icons.test.ts`
 * (`registerBcAggregatorInNavMain`) and the AST-anchor test style of
 * `code-writer-drizzle-anchor.test.ts` (`declareBackSchemaInBcRelations`):
 * a tmp-dir sandbox with a real file on disk, asserting on the saved content.
 *
 * design.md D3 (order gotcha): the `...<bc>Relations` spread MUST land in the
 * leading spread region — after the last existing spread, before the first
 * hand-written named override property (`hubApp`, `iamAccount`) — never
 * appended after them, since object spread is last-wins and a trailing
 * spread would shadow the hand-merged override bodies.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type { ModuleDefinitionSchema } from '../../../../src/generator/domain/model.js';

import { CodeWriter } from '../../../../src/generator/engine/code-writer/code-writer.js';

interface Sandbox {
  cleanup: () => void;
  root: string;
  srcDir: string;
}

function makeSandbox(): Sandbox {
  const root = fs.mkdtempSync(path.join(tmpdir(), 'code-writer-drizzle-aggregation-'));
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

function makeCodeWriter(srcDir: string): CodeWriter {
  return makeCodeWriterForBc(srcDir, 'iam', 'user', 'users');
}

function makeCodeWriterForBc(
  srcDir: string,
  boundedContextName: string,
  moduleName: string,
  moduleNames: string,
): CodeWriter {
  const pascalBc = boundedContextName[0].toUpperCase() + boundedContextName.slice(1);
  const pascalModule = moduleName[0].toUpperCase() + moduleName.slice(1);
  return new CodeWriter({
    aggregateName: `${pascalBc}${pascalModule}`,
    apiDirectory: '@api',
    appDirectory: '@app',
    boundedContextName,
    hasI18n: false,
    moduleName,
    moduleNames,
    srcDirectory: path.relative(process.cwd(), srcDir),
  });
}

/** A minimal `ModuleDefinitionSchema` for driving `declareBackSchemaInBcRelations`. */
function makeSchema(
  boundedContextName: string,
  moduleName: string,
  moduleNames: string,
): ModuleDefinitionSchema {
  const pascalBc = boundedContextName[0].toUpperCase() + boundedContextName.slice(1);
  const pascalModule = moduleName[0].toUpperCase() + moduleName.slice(1);
  return {
    aggregateName: `${pascalBc}${pascalModule}`,
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 255, name: 'name', nullable: false, type: 'varchar' },
    ],
    boundedContextName,
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName,
    moduleNames,
  };
}

function aggregationFilePath(srcDir: string): string {
  return path.join(srcDir, '@config', 'drizzle', 'aurora-drizzle-schema.ts');
}

function writeAggregationFile(srcDir: string, content: string): string {
  const filePath = aggregationFilePath(srcDir);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
  return filePath;
}

function readAggregationFile(srcDir: string): string {
  return fs.readFileSync(aggregationFilePath(srcDir), 'utf8');
}

/** The shipped empty-scaffold base case (D5). */
const EMPTY_SCAFFOLD = `export const auroraDrizzleSchema = {};

export const auroraDrizzleRelations = {};
`;

/** A hand-maintained aggregation with leading spreads + named overrides (D3). */
const AGGREGATION_WITH_OVERRIDES = `import { iamSchema, iamRelations } from '@app/iam/iam.relations';

const crossBcRelations = {
  hubApp: {
    accounts: r.many.iamAccount(),
  },
};

export const auroraDrizzleSchema = { ...iamSchema };

export const auroraDrizzleRelations = {
  ...iamRelations,
  hubApp: crossBcRelations.hubApp,
  iamAccount: { tenant: r.one.iamTenant() },
};
`;

describe('CodeWriter.registerBcInDrizzleAggregation', () => {
  let sandbox: Sandbox;

  beforeEach(() => {
    sandbox = makeSandbox();
  });

  afterEach(() => {
    sandbox.cleanup();
  });

  it('first-registration writes the import plus both spreads into an empty scaffold', async () => {
    writeAggregationFile(sandbox.srcDir, EMPTY_SCAFFOLD);
    const writer = makeCodeWriter(sandbox.srcDir);

    await writer.registerBcInDrizzleAggregation('common');

    const written = readAggregationFile(sandbox.srcDir);
    expect(written).to.match(
      /import \{ commonSchema, commonRelations \} from '@app\/common\/common\.relations\.js';/,
    );
    expect(written).to.contain('...commonSchema');
    expect(written).to.contain('...commonRelations');
  });

  it('is a no-op on second registration of the same bounded context', async () => {
    writeAggregationFile(sandbox.srcDir, EMPTY_SCAFFOLD);
    const writer = makeCodeWriter(sandbox.srcDir);

    await writer.registerBcInDrizzleAggregation('common');
    const once = readAggregationFile(sandbox.srcDir);

    await writer.registerBcInDrizzleAggregation('common');
    const twice = readAggregationFile(sandbox.srcDir);

    expect(twice).to.equal(once);
    expect((once.match(/\.\.\.commonSchema/g) ?? []).length).to.equal(1);
    expect((once.match(/\.\.\.commonRelations/g) ?? []).length).to.equal(1);
    expect(
      (once.match(/import \{ commonSchema, commonRelations \}/g) ?? []).length,
    ).to.equal(1);
  });

  it('registers multiple bounded contexts in order without dropping the first', async () => {
    writeAggregationFile(sandbox.srcDir, EMPTY_SCAFFOLD);
    const writer = makeCodeWriter(sandbox.srcDir);

    await writer.registerBcInDrizzleAggregation('common');
    await writer.registerBcInDrizzleAggregation('tools');

    const written = readAggregationFile(sandbox.srcDir);
    expect(written).to.contain('...commonSchema');
    expect(written).to.contain('...commonRelations');
    expect(written).to.contain('...toolsSchema');
    expect(written).to.contain('...toolsRelations');
    expect(written).to.match(
      /import \{ commonSchema, commonRelations \} from '@app\/common\/common\.relations\.js';/,
    );
    expect(written).to.match(
      /import \{ toolsSchema, toolsRelations \} from '@app\/tools\/tools\.relations\.js';/,
    );

    const commonPos = written.indexOf('...commonSchema');
    const toolsPos = written.indexOf('...toolsSchema');
    expect(commonPos).to.be.lessThan(toolsPos);
  });

  it('inserts the relations spread before the named override properties and preserves them', async () => {
    writeAggregationFile(sandbox.srcDir, AGGREGATION_WITH_OVERRIDES);
    const writer = makeCodeWriter(sandbox.srcDir);

    await writer.registerBcInDrizzleAggregation('common');

    const written = readAggregationFile(sandbox.srcDir);
    const relationsDeclPos = written.indexOf('export const auroraDrizzleRelations');
    const commonPos = written.indexOf('...commonRelations', relationsDeclPos);
    const hubAppPos = written.indexOf('hubApp:', relationsDeclPos);
    expect(commonPos).to.be.greaterThan(-1);
    expect(commonPos).to.be.lessThan(hubAppPos);

    // hand-written content untouched
    expect(written).to.contain('const crossBcRelations = {');
    expect(written).to.contain('accounts: r.many.iamAccount()');
    expect(written).to.contain('hubApp: crossBcRelations.hubApp');
    expect(written).to.contain('iamAccount: { tenant: r.one.iamTenant() }');
    expect(written).to.contain('...iamSchema');
    expect(written).to.contain('...iamRelations');
  });

  it('skips with a warning and leaves the file unchanged on a non-canonical shape', async () => {
    const reshaped = `const externalSchema = buildSchema();

export const auroraDrizzleSchema = externalSchema;

export const auroraDrizzleRelations = {};
`;
    const filePath = writeAggregationFile(sandbox.srcDir, reshaped);
    const before = fs.readFileSync(filePath, 'utf8');

    await makeCodeWriter(sandbox.srcDir).registerBcInDrizzleAggregation('common');

    const after = fs.readFileSync(filePath, 'utf8');
    expect(after).to.equal(before);
  });

  it('is a no-op (no throw) when the aggregation file does not exist', async () => {
    const writer = makeCodeWriter(sandbox.srcDir);

    await writer.registerBcInDrizzleAggregation('common');
    expect(fs.existsSync(aggregationFilePath(sandbox.srcDir))).to.equal(false);
  });

  // ── WIRING guard ──────────────────────────────────────────────────────
  // `declareBackSchemaInBcRelations` (the method `back.handler.ts` invokes per module and per
  // pivot) registers the bounded context in the developer-owned `project.composition.ts`, never in
  // the generated `aurora-drizzle-schema.ts` (task 5.14). The isolated tests above cover the
  // legacy installer path, which still writes the aggregation file.

  const PROJECT_COMPOSITION = `export const projectDrizzleSchema = {};

export const projectDrizzleRelations = {};

export const projectFieldSchemas = {};
`;

  function writeProjectComposition(): string {
    const filePath = path.join(sandbox.srcDir, 'project.composition.ts');
    fs.writeFileSync(filePath, PROJECT_COMPOSITION, 'utf8');
    return filePath;
  }

  it('wiring: drives declareBackSchemaInBcRelations end-to-end and lands the import + both spreads in project.composition.ts, not in the aggregation', async () => {
    writeAggregationFile(sandbox.srcDir, EMPTY_SCAFFOLD);
    const compositionPath = writeProjectComposition();
    const writer = makeCodeWriter(sandbox.srcDir); // BC = 'iam'

    await writer.declareBackSchemaInBcRelations(makeSchema('iam', 'user', 'users'));

    const written = fs.readFileSync(compositionPath, 'utf8');
    expect(written).to.match(
      /import \{ iamSchema, iamRelations \} from '@app\/iam\/iam\.relations\.js';/,
    );
    expect(written).to.contain('...iamSchema');
    expect(written).to.contain('...iamRelations');
    expect(readAggregationFile(sandbox.srcDir)).to.equal(EMPTY_SCAFFOLD);
  });

  it("wiring: registers under the CodeWriter's constructor boundedContextName, not the schema's (pivot BC-attribution)", async () => {
    // Mirrors back.handler.ts's pivot path: the CodeWriter is constructed with
    // the PIVOT's own boundedContextName, so registration MUST key off
    // `this.boundedContextName` (constructor), never the schema argument. Here
    // the two deliberately DIFFER — writer BC = 'common', schema BC = 'iam'.
    const compositionPath = writeProjectComposition();
    const writer = makeCodeWriterForBc(sandbox.srcDir, 'common', 'thing', 'things');

    await writer.declareBackSchemaInBcRelations(makeSchema('iam', 'user', 'users'));

    const written = fs.readFileSync(compositionPath, 'utf8');
    expect(written).to.contain('...commonSchema');
    expect(written).to.contain('...commonRelations');
    expect(written).to.match(
      /import \{ commonSchema, commonRelations \} from '@app\/common\/common\.relations\.js';/,
    );
    expect(written).to.not.contain('...iamSchema');
    expect(written).to.not.contain('...iamRelations');
  });

  it('wiring: absorbs the repeated per-module/per-pivot firing — driving twice converges to one spread pair', async () => {
    const compositionPath = writeProjectComposition();
    const writer = makeCodeWriter(sandbox.srcDir); // BC = 'iam'

    // Two modules of the same BC (addReferences fires once per module).
    await writer.declareBackSchemaInBcRelations(makeSchema('iam', 'user', 'users'));
    await writer.declareBackSchemaInBcRelations(makeSchema('iam', 'role', 'roles'));

    const written = fs.readFileSync(compositionPath, 'utf8');
    expect((written.match(/\.\.\.iamSchema/g) ?? []).length).to.equal(1);
    expect((written.match(/\.\.\.iamRelations/g) ?? []).length).to.equal(1);
    expect(
      (written.match(/import \{ iamSchema, iamRelations \}/g) ?? []).length,
    ).to.equal(1);
  });
});
