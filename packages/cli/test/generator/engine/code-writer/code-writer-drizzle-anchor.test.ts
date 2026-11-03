/**
 * code-writer — Drizzle AST anchor (retarget-cli-codegen-to-drizzle §8,
 * design D3; upsert mechanism rewritten to ts-morph AST in group 13, design
 * D12).
 *
 * The old anchor was the `SequelizeModule.forFeature([...])` call expression
 * inside the @api module's `imports:` array — `getModelArrayArgument()` found
 * it or THREW. Its successor is the per-BC relations file
 * (`@app/<bc>/<bc>.relations.ts`, BC root — moved from `@api/<bc>/` in F5
 * group 12.1) with the stably-named exported variable `<bcCamel>Schema`: the
 * code-writer upserts each module's table entry there idempotently, CREATING
 * the file when it does not exist yet (first module of a BC — no throw).
 *
 * Group 13 amendment (user rationale: "the `AURORA:*` marker comments don't
 * add anything, the code is semantic enough"): the upsert is no longer a
 * text-marker transform — it locates the import, the `<bcCamel>Schema`
 * property, and the `defineRelations(...)` callback's property by ts-morph
 * AST shape, and the emitted files carry ZERO `AURORA:` comments.
 *
 * Also covered: `declareBackApplicationItemsInModule` registers providers/
 * controllers WITHOUT touching the module's `imports:` array (no model
 * registration exists in the Drizzle world), and
 * `generateBackAppBoundedContextReferences` aggregates
 * `<Bc>Drizzle<Mod>Repository` (no Model entry, no Sequelize name, no I18n
 * variant).
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import type {
  ModuleDefinitionSchema,
  Property,
} from '../../../../src/generator/domain/model.js';

import { CodeWriter } from '../../../../src/generator/engine/code-writer/code-writer.js';
import { SCAFFOLD_BACKEND_PROJECT_COMPOSITION } from '../../../helpers/scaffold-project-composition.js';

interface Sandbox {
  cleanup: () => void;
  root: string;
  srcDir: string;
}

function makeSandbox(): Sandbox {
  const root = fs.mkdtempSync(path.join(tmpdir(), 'code-writer-drizzle-'));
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

  fs.writeFileSync(
    path.join(srcDir, 'project.composition.ts'),
    SCAFFOLD_BACKEND_PROJECT_COMPOSITION,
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

function makeCodeWriter(
  srcDir: string,
  moduleName = 'user',
  moduleNames = 'users',
): CodeWriter {
  return new CodeWriter({
    aggregateName: 'IamUser',
    apiDirectory: '@api',
    appDirectory: '@app',
    boundedContextName: 'iam',
    hasI18n: false,
    moduleName,
    moduleNames,
    packageOwnedBoundedContexts: new Map(),
    srcDirectory: path.relative(process.cwd(), srcDir),
  });
}

/** Writer for an i18n aggregate, parameterized by strategy — table emits a companion repo. */
function makeI18nCodeWriter(
  srcDir: string,
  i18nStrategy: 'embedded' | 'table',
  moduleName = 'country',
  moduleNames = 'countries',
): CodeWriter {
  return new CodeWriter({
    aggregateName: `Iam${moduleName[0].toUpperCase()}${moduleName.slice(1)}`,
    apiDirectory: '@api',
    appDirectory: '@app',
    boundedContextName: 'iam',
    hasI18n: true,
    i18nStrategy,
    moduleName,
    moduleNames,
    packageOwnedBoundedContexts: new Map(),
    srcDirectory: path.relative(process.cwd(), srcDir),
  });
}

/** Writer for a `hasCustomFields` aggregate — emits a companion value repository. */
function makeCustomFieldValueCodeWriter(
  srcDir: string,
  hasCustomFields: boolean,
  moduleName = 'tag',
  moduleNames = 'tags',
): CodeWriter {
  return new CodeWriter({
    aggregateName: `Iam${moduleName[0].toUpperCase()}${moduleName.slice(1)}`,
    apiDirectory: '@api',
    appDirectory: '@app',
    boundedContextName: 'iam',
    hasCustomFields,
    hasI18n: false,
    moduleName,
    moduleNames,
    packageOwnedBoundedContexts: new Map(),
    srcDirectory: path.relative(process.cwd(), srcDir),
  });
}

/** Realistic i18n-table property shape: base column + isI18n columns (name/slug). */
const I18N_TABLE_PROPERTIES: Property[] = [
  { name: 'id', nullable: false, primaryKey: true, type: 'id' },
  { maxLength: 2, name: 'iso3166Alpha2', nullable: false, type: 'varchar' },
  {
    isI18n: true,
    maxLength: 128,
    name: 'name',
    nullable: false,
    type: 'varchar',
  },
  {
    isI18n: true,
    maxLength: 160,
    name: 'slug',
    nullable: true,
    type: 'varchar',
  },
];

/** The Drizzle-shaped @api module the template now emits — NO SequelizeModule.forFeature. */
const DRIZZLE_MODULE_SOURCE = `import { boundedContexts, permissions } from '@app/iam/iam.seed';
import { SharedModule } from '@aurora/shared.module';
import { BoundedContextDeclaration } from '@aurorajs.dev/core-back';
import { Module } from '@nestjs/common';

@Module({
  imports: [
    SharedModule,
  ],
  controllers: [],
  providers: [
    { provide: BoundedContextDeclaration, useValue: new BoundedContextDeclaration(boundedContexts, permissions) },
  ],
})
export class IamModule {}
`;

/** The Drizzle-shaped @app BC barrel scaffold — no <Bc>Models aggregator. */
const APP_BARREL_SOURCE = `export const IamHandlers = [];
export const IamServices = [];
export const IamRepositories = [];
`;

function writeApiModule(srcDir: string): string {
  const dir = path.join(srcDir, '@api', 'iam');
  fs.mkdirSync(dir, { recursive: true });
  const filePath = path.join(dir, 'iam.module.ts');
  fs.writeFileSync(filePath, DRIZZLE_MODULE_SOURCE, 'utf8');
  return filePath;
}

function writeAppBarrel(srcDir: string): string {
  const dir = path.join(srcDir, '@app', 'iam');
  fs.mkdirSync(dir, { recursive: true });
  const filePath = path.join(dir, 'index.ts');
  fs.writeFileSync(filePath, APP_BARREL_SOURCE, 'utf8');
  return filePath;
}

function makeSchema(
  moduleName: string,
  moduleNames: string,
): ModuleDefinitionSchema {
  return {
    aggregateName: `Iam${moduleName[0].toUpperCase()}${moduleName.slice(1)}`,
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 255, name: 'name', nullable: false, type: 'varchar' },
    ],
    boundedContextName: 'iam',
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName,
    moduleNames,
  };
}

const USER_PROPERTIES: Property[] = [
  { name: 'id', nullable: false, primaryKey: true, type: 'id' },
  { maxLength: 255, name: 'name', nullable: false, type: 'varchar' },
];

describe('code-writer — Drizzle AST anchor (retarget §8)', () => {
  let sandbox: Sandbox;

  beforeEach(() => {
    sandbox = makeSandbox();
  });

  afterEach(() => {
    sandbox.cleanup();
  });

  describe('declareBackApplicationItemsInModule — no SequelizeModule.forFeature anchor', () => {
    it('does NOT throw on a Drizzle-shaped module without SequelizeModule.forFeature', async () => {
      const modulePath = writeApiModule(sandbox.srcDir);
      const writer = makeCodeWriter(sandbox.srcDir);

      await writer.declareBackApplicationItemsInModule();

      const written = fs.readFileSync(modulePath, 'utf8');
      expect(written).to.not.contain('SequelizeModule');
    });

    it('registers handlers/services/repositories/resolvers as providers and controllers', async () => {
      const modulePath = writeApiModule(sandbox.srcDir);
      const writer = makeCodeWriter(sandbox.srcDir);

      await writer.declareBackApplicationItemsInModule();

      const written = fs.readFileSync(modulePath, 'utf8');
      expect(written).to.contain('...IamHandlers');
      expect(written).to.contain('...IamServices');
      expect(written).to.contain('...IamRepositories');
      expect(written).to.contain('...IamUserApiResolvers');
      expect(written).to.contain('...IamUserApiControllers');
    });

    it('does NOT import or register a <Bc>Models aggregator (no model registration in Drizzle)', async () => {
      const modulePath = writeApiModule(sandbox.srcDir);
      const writer = makeCodeWriter(sandbox.srcDir);

      await writer.declareBackApplicationItemsInModule();

      const written = fs.readFileSync(modulePath, 'utf8');
      expect(written).to.not.contain('IamModels');
    });
  });

  describe('declareBackSchemaInBcRelations — stably-named exported schema anchor', () => {
    it('CREATES the per-BC relations file with the exported anchor when missing (first module — no throw)', async () => {
      const writer = makeCodeWriter(sandbox.srcDir);

      await writer.declareBackSchemaInBcRelations(makeSchema('user', 'users'));

      const relationsPath = path.join(
        sandbox.srcDir,
        '@app',
        'iam',
        'iam.relations.ts',
      );
      expect(fs.existsSync(relationsPath), 'relations file must be created').to
        .be.true;

      const written = fs.readFileSync(relationsPath, 'utf8');
      expect(written).to.contain('export const iamSchema');
      expect(written).to.contain(
        'export const iamRelations = defineRelations(iamSchema',
      );
      expect(written).to.contain('iamUser: iamUserTable');
      expect(written).to.match(
        /import \{ iamUserTable \} from '@app\/iam\/user\/index\.js'/,
      );
      // group 13: the marker mechanism is gone — the file must carry ZERO
      // `AURORA:*` comments (user rationale: "the code is semantic enough").
      expect(written).to.not.contain('AURORA:');
    });

    it('is idempotent — registering the same module twice yields identical content', async () => {
      const writer = makeCodeWriter(sandbox.srcDir);
      const schema = makeSchema('user', 'users');

      await writer.declareBackSchemaInBcRelations(schema);
      const relationsPath = path.join(
        sandbox.srcDir,
        '@app',
        'iam',
        'iam.relations.ts',
      );
      const once = fs.readFileSync(relationsPath, 'utf8');

      await writer.declareBackSchemaInBcRelations(schema);
      const twice = fs.readFileSync(relationsPath, 'utf8');

      expect(twice).to.equal(once);
    });

    it('does NOT duplicate the import when re-registering the same module (AST upsert, not append)', async () => {
      const writer = makeCodeWriter(sandbox.srcDir);
      const schema = makeSchema('user', 'users');

      await writer.declareBackSchemaInBcRelations(schema);
      await writer.declareBackSchemaInBcRelations(schema);

      const relationsPath = path.join(
        sandbox.srcDir,
        '@app',
        'iam',
        'iam.relations.ts',
      );
      const written = fs.readFileSync(relationsPath, 'utf8');

      expect(
        (written.match(/import \{ iamUserTable \}/g) ?? []).length,
      ).to.equal(1);
      expect((written.match(/iamUser: iamUserTable/g) ?? []).length).to.equal(
        1,
      );
    });

    it('registering a SECOND module upserts only its entry, preserving the first', async () => {
      const writer = makeCodeWriter(sandbox.srcDir);
      await writer.declareBackSchemaInBcRelations(makeSchema('user', 'users'));
      await writer.declareBackSchemaInBcRelations(makeSchema('role', 'roles'));

      const relationsPath = path.join(
        sandbox.srcDir,
        '@app',
        'iam',
        'iam.relations.ts',
      );
      const written = fs.readFileSync(relationsPath, 'utf8');

      expect(written).to.contain('iamUser: iamUserTable');
      expect(written).to.contain('iamRole: iamRoleTable');
      expect(written).to.not.contain('AURORA:');
    });

    it('throws a descriptive error when the file exists but the `iamSchema` object literal is missing (corrupted file)', async () => {
      const dir = path.join(sandbox.srcDir, '@app', 'iam');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(
        path.join(dir, 'iam.relations.ts'),
        '// not a relations file\n',
        'utf8',
      );

      const writer = makeCodeWriter(sandbox.srcDir);

      let caught: unknown;
      try {
        await writer.declareBackSchemaInBcRelations(makeSchema('user', 'users'));
      } catch (error) {
        caught = error;
      }

      expect(caught).to.be.instanceOf(Error);
      expect((caught as Error).message).to.match(/iamSchema/);
    });

    it('ALSO upserts the value table entry when hasCustomFields is true (add-custom-fields, group 1)', async () => {
      const writer = makeCodeWriter(
        sandbox.srcDir,
        'custom-fields-sample',
        'custom-fields-samples',
      );
      const schema: ModuleDefinitionSchema = {
        ...makeSchema('custom-fields-sample', 'custom-fields-samples'),
        // makeSchema derives the aggregate name from the kebab module name, which is not an identifier
        aggregateName: 'IamCustomFieldsSample',
        hasCustomFields: true,
      };

      await writer.declareBackSchemaInBcRelations(schema);

      const relationsPath = path.join(
        sandbox.srcDir,
        '@app',
        'iam',
        'iam.relations.ts',
      );
      const written = fs.readFileSync(relationsPath, 'utf8');

      // Parent entry gets the customFieldValues many-relation.
      expect(written).to.contain(
        'iamCustomFieldsSample: iamCustomFieldsSampleTable',
      );
      expect(written).to.match(
        /customFieldValues:\s*r\.many\.iamCustomFieldsSampleCustomFieldValue\(/,
      );
      // The value table gets its OWN schema-map entry (same barrel import).
      expect(written).to.contain(
        'iamCustomFieldsSampleCustomFieldValue: iamCustomFieldsSampleCustomFieldValueTable',
      );
      expect(written).to.match(
        /import \{ iamCustomFieldsSampleTable, iamCustomFieldsSampleCustomFieldValueTable \} from '@app\/iam\/custom-fields-sample\/index\.js'/,
      );
      // Inverse one-relation on the value table's own entry.
      expect(written).to.match(
        /customFieldsSample:\s*r\.one\.iamCustomFieldsSample\(\)/,
      );
    });

    it('does NOT upsert a second entry when hasCustomFields is absent (non-breaking)', async () => {
      const writer = makeCodeWriter(sandbox.srcDir, 'user', 'users');
      await writer.declareBackSchemaInBcRelations(makeSchema('user', 'users'));

      const relationsPath = path.join(
        sandbox.srcDir,
        '@app',
        'iam',
        'iam.relations.ts',
      );
      const written = fs.readFileSync(relationsPath, 'utf8');

      expect(written).to.not.contain('CustomFieldValue');
    });

    it('throws a descriptive error when `iamSchema` exists but `defineRelations(...)` cannot be located (corrupted file)', async () => {
      const dir = path.join(sandbox.srcDir, '@app', 'iam');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(
        path.join(dir, 'iam.relations.ts'),
        'export const iamSchema = {};\n',
        'utf8',
      );

      const writer = makeCodeWriter(sandbox.srcDir);

      let caught: unknown;
      try {
        await writer.declareBackSchemaInBcRelations(makeSchema('user', 'users'));
      } catch (error) {
        caught = error;
      }

      expect(caught).to.be.instanceOf(Error);
      expect((caught as Error).message).to.match(/defineRelations/);
    });

    it('does NOT upsert a cross-BC relation into the per-BC file (design.md D1/D3: defineRelations(iamSchema, ...) cannot address a foreign table) — `buildBcRelationsModuleEntry` now builds cross-BC entries too (tasks.md group 2), so this file must filter them out until group 5 wires their routing to the merged assembly point', async () => {
      const writer = makeCodeWriter(sandbox.srcDir, 'app', 'apps');
      const schema: ModuleDefinitionSchema = {
        aggregateName: 'IamApp',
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
        boundedContextName: 'iam',
        hasAuditing: false,
        hasOAuth: false,
        hasTenant: false,
        moduleName: 'app',
        moduleNames: 'apps',
      };

      await writer.declareBackSchemaInBcRelations(schema);

      const relationsPath = path.join(
        sandbox.srcDir,
        '@app',
        'iam',
        'iam.relations.ts',
      );
      const written = fs.readFileSync(relationsPath, 'utf8');

      // the module's own entry is still written...
      expect(written).to.contain('iamApp: iamAppTable');
      // ...but its cross-BC relation is NOT — it would reference
      // `r.oAuthApplication`, which does not exist in `iamSchema`.
      expect(written).to.not.contain('oAuthApplication');
      expect(written).to.match(/iamApp:\s*\{\}/);
    });
  });

  describe('generateBackAppBoundedContextReferences — Drizzle repository naming', () => {
    it('aggregates <Bc>Drizzle<Mod>Repository into <Bc>Repositories (import + array item)', async () => {
      const barrelPath = writeAppBarrel(sandbox.srcDir);
      const writer = makeCodeWriter(sandbox.srcDir);

      await writer.generateBackAppBoundedContextReferences(USER_PROPERTIES);

      const written = fs.readFileSync(barrelPath, 'utf8');
      expect(written).to.contain('IamDrizzleUserRepository');
      expect(written).to.match(
        /IamRepositories = \[[^\]]*IamDrizzleUserRepository/s,
      );
      expect(written).to.contain('...IamUserHandlers');
      expect(written).to.contain('...IamUserServices');
    });

    it('does NOT emit the Sequelize repository name, a Model entry, or the I18n variant', async () => {
      const barrelPath = writeAppBarrel(sandbox.srcDir);
      const writer = makeCodeWriter(sandbox.srcDir);

      await writer.generateBackAppBoundedContextReferences(USER_PROPERTIES);

      const written = fs.readFileSync(barrelPath, 'utf8');
      expect(written).to.not.contain('IamSequelizeUserRepository');
      expect(written).to.not.contain('IamUserModel');
      expect(written).to.not.contain('I18n');
    });

    it('is idempotent — running twice yields identical content', async () => {
      const barrelPath = writeAppBarrel(sandbox.srcDir);
      const writer = makeCodeWriter(sandbox.srcDir);

      await writer.generateBackAppBoundedContextReferences(USER_PROPERTIES);
      const once = fs.readFileSync(barrelPath, 'utf8');

      await writer.generateBackAppBoundedContextReferences(USER_PROPERTIES);
      const twice = fs.readFileSync(barrelPath, 'utf8');

      expect(twice).to.equal(once);
    });
  });

  // A NestJS boot resolves providers at instantiation time — tsc/compile-check
  // can't catch a missing provider. The i18n-`table` create/update/delete
  // services INJECT `<Bc>Drizzle<Mod>I18nRepository`, so it MUST be registered
  // in `<Bc>Repositories` (which the module spreads into `providers`), or the
  // real boot fails with "can't resolve dependencies of <Bc>Create<Mod>Service".
  describe('generateBackAppBoundedContextReferences — i18n table companion repository', () => {
    it('registers the companion <Bc>Drizzle<Mod>I18nRepository for an i18n-table module', async () => {
      const barrelPath = writeAppBarrel(sandbox.srcDir);
      const writer = makeI18nCodeWriter(sandbox.srcDir, 'table');

      await writer.generateBackAppBoundedContextReferences(I18N_TABLE_PROPERTIES);

      const written = fs.readFileSync(barrelPath, 'utf8');
      // both the base and the companion repo registered in the array
      expect(written).to.match(
        /IamRepositories = \[[^\]]*IamDrizzleCountryRepository/s,
      );
      expect(written).to.match(
        /IamRepositories = \[[^\]]*IamDrizzleCountryI18nRepository/s,
      );
      // both imported from the module barrel
      expect(written).to.contain('IamDrizzleCountryI18nRepository');
    });

    it('does NOT register a companion repo for an embedded i18n module', async () => {
      const barrelPath = writeAppBarrel(sandbox.srcDir);
      const writer = makeI18nCodeWriter(sandbox.srcDir, 'embedded');

      await writer.generateBackAppBoundedContextReferences(I18N_TABLE_PROPERTIES);

      const written = fs.readFileSync(barrelPath, 'utf8');
      expect(written).to.contain('IamDrizzleCountryRepository');
      expect(written).to.not.contain('I18nRepository');
    });

    it('does NOT register a companion repo for a non-i18n module', async () => {
      const barrelPath = writeAppBarrel(sandbox.srcDir);
      const writer = makeCodeWriter(sandbox.srcDir);

      await writer.generateBackAppBoundedContextReferences(USER_PROPERTIES);

      const written = fs.readFileSync(barrelPath, 'utf8');
      expect(written).to.not.contain('I18nRepository');
    });

    it('is idempotent for an i18n-table module — running twice yields identical content', async () => {
      const barrelPath = writeAppBarrel(sandbox.srcDir);
      const writer = makeI18nCodeWriter(sandbox.srcDir, 'table');

      await writer.generateBackAppBoundedContextReferences(I18N_TABLE_PROPERTIES);
      const once = fs.readFileSync(barrelPath, 'utf8');

      await writer.generateBackAppBoundedContextReferences(I18N_TABLE_PROPERTIES);
      const twice = fs.readFileSync(barrelPath, 'utf8');

      expect(twice).to.equal(once);
    });
  });

  // A NestJS boot resolves providers at instantiation time — tsc/compile-check
  // can't catch a missing provider. The generated
  // `<Bc><Mod>CustomFieldValueService` (design.md D2 of
  // complete-custom-fields-capability) injects
  // `<Bc>Drizzle<Mod>CustomFieldValueRepository`, so it MUST be registered in
  // `<Bc>Repositories` (which the module spreads into `providers`), or the
  // real boot fails with "can't resolve dependencies of
  // <Bc>Create<Mod>Handler ... <Bc><Mod>CustomFieldValueService at index [N]
  // is available in the <Bc>Module module" — measured on the fixture BC
  // (T-163) before this fix.
  describe('generateBackAppBoundedContextReferences — custom-field-value companion repository', () => {
    it('registers the companion <Bc>Drizzle<Mod>CustomFieldValueRepository for a hasCustomFields module', async () => {
      const barrelPath = writeAppBarrel(sandbox.srcDir);
      const writer = makeCustomFieldValueCodeWriter(sandbox.srcDir, true);

      await writer.generateBackAppBoundedContextReferences(USER_PROPERTIES);

      const written = fs.readFileSync(barrelPath, 'utf8');
      // both the base and the companion repo registered in the array
      expect(written).to.match(/IamRepositories = \[[^\]]*IamDrizzleTagRepository/s);
      expect(written).to.match(
        /IamRepositories = \[[^\]]*IamDrizzleTagCustomFieldValueRepository/s,
      );
      // imported from the module barrel
      expect(written).to.contain('IamDrizzleTagCustomFieldValueRepository');
    });

    it('does NOT register a companion repo when hasCustomFields is absent', async () => {
      const barrelPath = writeAppBarrel(sandbox.srcDir);
      const writer = makeCustomFieldValueCodeWriter(sandbox.srcDir, false);

      await writer.generateBackAppBoundedContextReferences(USER_PROPERTIES);

      const written = fs.readFileSync(barrelPath, 'utf8');
      expect(written).to.contain('IamDrizzleTagRepository');
      expect(written).to.not.contain('CustomFieldValueRepository');
    });

    it('is idempotent for a hasCustomFields module — running twice yields identical content', async () => {
      const barrelPath = writeAppBarrel(sandbox.srcDir);
      const writer = makeCustomFieldValueCodeWriter(sandbox.srcDir, true);

      await writer.generateBackAppBoundedContextReferences(USER_PROPERTIES);
      const once = fs.readFileSync(barrelPath, 'utf8');

      await writer.generateBackAppBoundedContextReferences(USER_PROPERTIES);
      const twice = fs.readFileSync(barrelPath, 'utf8');

      expect(twice).to.equal(once);
    });
  });
});
