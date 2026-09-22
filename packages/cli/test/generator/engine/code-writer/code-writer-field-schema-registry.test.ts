/**
 * CodeWriter.registerModuleInFieldSchemaRegistry — harden-generator-emission-contract
 * (section 8, Defect D): the generator maintains the masked-property field-schema
 * registry `src/@config/drizzle/aurora-field-schemas.ts` the same way
 * `registerBcInDrizzleAggregation` already maintains `aurora-drizzle-schema.ts`
 * (design D10) — sibling mechanism, same location, same import discipline,
 * DIFFERENT shape: this registry is keyed PER AGGREGATE (a named property,
 * `<AggregateName>: <Bc><Mod>FieldSchema`), not per bounded context (a spread).
 *
 * Mirrors the sandbox/fixture style of `code-writer-drizzle-aggregation.test.ts`.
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
  const root = fs.mkdtempSync(path.join(tmpdir(), 'code-writer-field-schema-registry-'));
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

function makeSchema(
  boundedContextName: string,
  moduleName: string,
  moduleNames: string,
  aggregateName: string,
  hasCustomFields = false,
): ModuleDefinitionSchema {
  return {
    aggregateName,
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 255, name: 'name', nullable: false, type: 'varchar' },
    ],
    boundedContextName,
    hasAuditing: false,
    hasCustomFields,
    hasOAuth: false,
    hasTenant: false,
    moduleName,
    moduleNames,
  };
}

function registryFilePath(srcDir: string): string {
  return path.join(srcDir, '@config', 'drizzle', 'aurora-field-schemas.ts');
}

function writeRegistryFile(srcDir: string, content: string): string {
  const filePath = registryFilePath(srcDir);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
  return filePath;
}

function readRegistryFile(srcDir: string): string {
  return fs.readFileSync(registryFilePath(srcDir), 'utf8');
}

const EMPTY_REGISTRY = `import { FieldSchema } from '@aurorajs.dev/core-back';

export const auroraFieldSchemas: Record<string, FieldSchema[]> = {};
`;

const REGISTRY_WITH_UNRELATED_ENTRIES = `import { CommonCountryFieldSchema } from '@app/common/country/domain';
import { IamTagFieldSchema } from '@app/iam/tag/domain';
import { FieldSchema } from '@aurorajs.dev/core-back';

export const auroraFieldSchemas: Record<string, FieldSchema[]> = {
  CommonCountry: CommonCountryFieldSchema,
  IamTag: IamTagFieldSchema,
};
`;

describe('CodeWriter.registerModuleInFieldSchemaRegistry', () => {
  let sandbox: Sandbox;

  beforeEach(() => {
    sandbox = makeSandbox();
  });

  afterEach(() => {
    sandbox.cleanup();
  });

  it('(a) generating a module whose bounded context is absent adds the barrel import AND the registry entry', async () => {
    writeRegistryFile(sandbox.srcDir, EMPTY_REGISTRY);
    const writer = makeCodeWriter(sandbox.srcDir);

    await writer.registerModuleInFieldSchemaRegistry(makeSchema('iam', 'user', 'users', 'IamUser'));

    const written = readRegistryFile(sandbox.srcDir);
    expect(written).to.match(/import \{ IamUserFieldSchema \} from '@app\/iam\/user\/domain\/index\.js';/);
    expect(written).to.contain('IamUser: IamUserFieldSchema');
  });

  it('(b) a second run is idempotent — no duplicate import, no duplicate entry', async () => {
    writeRegistryFile(sandbox.srcDir, EMPTY_REGISTRY);
    const writer = makeCodeWriter(sandbox.srcDir);

    await writer.registerModuleInFieldSchemaRegistry(makeSchema('iam', 'user', 'users', 'IamUser'));
    const once = readRegistryFile(sandbox.srcDir);

    await writer.registerModuleInFieldSchemaRegistry(makeSchema('iam', 'user', 'users', 'IamUser'));
    const twice = readRegistryFile(sandbox.srcDir);

    expect(twice).to.equal(once);
    expect((once.match(/IamUser: IamUserFieldSchema/g) ?? []).length).to.equal(1);
    expect((once.match(/import \{ IamUserFieldSchema \}/g) ?? []).length).to.equal(1);
  });

  it('(c) entries for unrelated bounded contexts are left untouched, neither pruned nor reordered', async () => {
    writeRegistryFile(sandbox.srcDir, REGISTRY_WITH_UNRELATED_ENTRIES);
    const writer = makeCodeWriter(sandbox.srcDir);

    await writer.registerModuleInFieldSchemaRegistry(makeSchema('production-planning', 'room', 'rooms', 'ProductionPlanningRoom'));

    const written = readRegistryFile(sandbox.srcDir);
    expect(written).to.contain('CommonCountry: CommonCountryFieldSchema');
    expect(written).to.contain('IamTag: IamTagFieldSchema');
    expect(written).to.contain("import { CommonCountryFieldSchema } from '@app/common/country/domain';");
    expect(written).to.contain("import { IamTagFieldSchema } from '@app/iam/tag/domain';");
    // New entry appended, existing order preserved (CommonCountry before IamTag).
    const commonPos = written.indexOf('CommonCountry:');
    const tagPos = written.indexOf('IamTag:');
    const newPos = written.indexOf('ProductionPlanningRoom:');
    expect(commonPos).to.be.lessThan(tagPos);
    expect(tagPos).to.be.lessThan(newPos);
  });

  it('is a no-op (no throw) when the registry file does not exist', async () => {
    const writer = makeCodeWriter(sandbox.srcDir);

    await writer.registerModuleInFieldSchemaRegistry(makeSchema('iam', 'user', 'users', 'IamUser'));
    expect(fs.existsSync(registryFilePath(sandbox.srcDir))).to.equal(false);
  });

  // ── hasCustomFields satellite (T-163) ──────────────────────────────────
  // `<mod>.field-schema.ts.eta` exports a SECOND FieldSchema const from the
  // SAME file — `<AggregateName>CustomFieldValueFieldSchema` — whenever
  // `hasCustomFields: true` (design.md D2, point 5). Both symbols are
  // re-exported from the SAME domain barrel, so both entries share the ONE
  // import path already used for the parent aggregate.
  it('(d) hasCustomFields: true also registers the CustomFieldValue satellite, from the same import path', async () => {
    writeRegistryFile(sandbox.srcDir, EMPTY_REGISTRY);
    const writer = makeCodeWriter(sandbox.srcDir);

    await writer.registerModuleInFieldSchemaRegistry(
      makeSchema('iam', 'tag', 'tags', 'IamTag', true),
    );

    const written = readRegistryFile(sandbox.srcDir);
    expect(written).to.contain('IamTag: IamTagFieldSchema');
    expect(written).to.contain('IamTagCustomFieldValue: IamTagCustomFieldValueFieldSchema');
    // ONE import declaration for '@app/iam/tag/domain/index.js', carrying BOTH symbols.
    const importMatches = [
      ...written.matchAll(/import \{ ([^}]+) \} from '@app\/iam\/tag\/domain\/index\.js';/g),
    ];
    expect(importMatches.length).to.equal(1);
    expect(importMatches[0][1]).to.contain('IamTagFieldSchema');
    expect(importMatches[0][1]).to.contain('IamTagCustomFieldValueFieldSchema');
  });

  it('(e) hasCustomFields absent/false registers ONLY the parent aggregate — no satellite entry', async () => {
    writeRegistryFile(sandbox.srcDir, EMPTY_REGISTRY);
    const writer = makeCodeWriter(sandbox.srcDir);

    await writer.registerModuleInFieldSchemaRegistry(makeSchema('iam', 'tag', 'tags', 'IamTag', false));

    const written = readRegistryFile(sandbox.srcDir);
    expect(written).to.contain('IamTag: IamTagFieldSchema');
    expect(written).to.not.contain('CustomFieldValue');
  });

  it('(f) hasCustomFields: true on an ALREADY-registered parent still adds the missing satellite entry', async () => {
    // Reproduces the T-163 defect: the parent aggregate was registered by an
    // earlier generation before `hasCustomFields` existed on the schema; a
    // later regen must still catch the satellite up, not skip it because the
    // parent's own property is already present.
    writeRegistryFile(
      sandbox.srcDir,
      `import { IamTagFieldSchema } from '@app/iam/tag/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

export const auroraFieldSchemas: Record<string, FieldSchema[]> = {
  IamTag: IamTagFieldSchema,
};
`,
    );
    const writer = makeCodeWriter(sandbox.srcDir);

    await writer.registerModuleInFieldSchemaRegistry(
      makeSchema('iam', 'tag', 'tags', 'IamTag', true),
    );

    const written = readRegistryFile(sandbox.srcDir);
    expect((written.match(/IamTag: IamTagFieldSchema/g) ?? []).length).to.equal(1);
    expect(written).to.contain('IamTagCustomFieldValue: IamTagCustomFieldValueFieldSchema');
  });

  it('(g) a second run with hasCustomFields: true is idempotent — no duplicate satellite entry or import', async () => {
    writeRegistryFile(sandbox.srcDir, EMPTY_REGISTRY);
    const writer = makeCodeWriter(sandbox.srcDir);

    await writer.registerModuleInFieldSchemaRegistry(
      makeSchema('iam', 'tag', 'tags', 'IamTag', true),
    );
    const once = readRegistryFile(sandbox.srcDir);

    await writer.registerModuleInFieldSchemaRegistry(
      makeSchema('iam', 'tag', 'tags', 'IamTag', true),
    );
    const twice = readRegistryFile(sandbox.srcDir);

    expect(twice).to.equal(once);
    expect(
      (once.match(/IamTagCustomFieldValue: IamTagCustomFieldValueFieldSchema/g) ?? []).length,
    ).to.equal(1);
    expect((once.match(/IamTagCustomFieldValueFieldSchema/g) ?? []).length).to.equal(2); // import + entry
  });

  // ── WIRING guard ──────────────────────────────────────────────────────
  // Mirrors code-writer-drizzle-aggregation.test.ts's wiring guard: exercise
  // the REAL call site inside declareBackSchemaInBcRelations, so deleting the
  // call there would fail this test even though the isolated tests above
  // still pass.
  it('wiring: declareBackSchemaInBcRelations registers the module in BOTH aggregation files', async () => {
    writeRegistryFile(sandbox.srcDir, EMPTY_REGISTRY);
    const drizzlePath = path.join(sandbox.srcDir, '@config', 'drizzle', 'aurora-drizzle-schema.ts');
    fs.writeFileSync(
      drizzlePath,
      'export const auroraDrizzleSchema = {};\n\nexport const auroraDrizzleRelations = {};\n',
      'utf8',
    );
    const writer = makeCodeWriter(sandbox.srcDir);

    await writer.declareBackSchemaInBcRelations(makeSchema('iam', 'user', 'users', 'IamUser'));

    const registryWritten = readRegistryFile(sandbox.srcDir);
    expect(registryWritten).to.contain('IamUser: IamUserFieldSchema');
    const drizzleWritten = fs.readFileSync(drizzlePath, 'utf8');
    expect(drizzleWritten).to.contain('...iamSchema');
  });
});
