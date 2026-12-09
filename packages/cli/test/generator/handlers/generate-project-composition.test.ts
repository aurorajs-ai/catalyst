/**
 * `catalyst generate` on a fresh scaffold registers the new module in the developer-owned
 * `project.composition.ts` of each stack and leaves every `@aurora-catalyst-generated` composition
 * file byte-identical (standardize-bc-packaging-and-install, task 5.14).
 *
 * The project is the rendered scaffold as is: its composition files are the generators' empty-set
 * output (task 5.4), so the test proves the real scaffold.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { format } from 'node:util';

import type { PackageOwnedBoundedContexts } from '../../../src/generator/domain/bounded-context-ownership.js';
import type {
  GenerationContext,
  ModuleDefinitionSchema,
  Property,
} from '../../../src/generator/domain/model.js';

import { BACKEND_COMPOSITION_PATHS } from '../../../src/generator/domain/backend-composition.js';
import { resolvePackageOwnedBoundedContexts } from '../../../src/generator/domain/bounded-context-ownership.js';
import { FRONTEND_COMPOSITION_PATHS } from '../../../src/generator/domain/frontend-composition.js';
import { loadTemplatePackageManifests } from '../../../src/generator/domain/package-manifest-loader.js';
import { assertRelationshipModulePathsExist } from '../../../src/generator/domain/schema-loader.js';
import { generateBackModule } from '../../../src/generator/handlers/back.handler.js';
import { generateFrontModule } from '../../../src/generator/handlers/front.handler.js';
import { renderScaffold } from '../../../src/generator/handlers/monorepo.handler.js';
import { renderProject } from '../../../src/generator/handlers/render-project.js';

const TEMPLATES = join(
  fileURLToPath(import.meta.url),
  '..',
  '..',
  '..',
  '..',
  'src',
  'templates',
);
const GENERATED_MARKER = '@aurora-catalyst-generated';

function makeSchema(
  moduleName: string,
  moduleNames: string,
  aggregateName: string,
  boundedContextName = 'sales',
  extraProperties: Property[] = [],
): ModuleDefinitionSchema {
  return {
    aggregateName,
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
      ...extraProperties,
    ],
    boundedContextName,
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName,
    moduleNames,
  };
}

function generationContext(
  scope: 'back' | 'front',
  schema: ModuleDefinitionSchema,
  packageOwnedBoundedContexts: PackageOwnedBoundedContexts = new Map(),
): GenerationContext {
  return {
    baseDir: scope === 'back' ? 'backend' : 'frontend',
    flags: { noGraphQLTypes: true },
    lockFiles: [],
    overwrittenFiles: [],
    packageOwnedBoundedContexts,
    schema,
    scope,
  };
}

/** A many-to-one foreign key `<field>Id` to `modulePath`. */
function manyToOne(
  field: string,
  aggregateName: string,
  modulePath: string,
): Property {
  return {
    name: `${field}Id`,
    nullable: true,
    relationship: { aggregateName, field, modulePath, type: 'many-to-one' },
    type: 'id',
  } as Property;
}

/** Every file under `root` that carries the generated header, keyed by its path relative to `root`. */
function generatedFiles(root: string): Record<string, string> {
  const found: Record<string, string> = {};
  const walk = (directory: string): void => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);

      if (entry.isDirectory()) walk(path);
      else if (fs.readFileSync(path, 'utf8').includes(GENERATED_MARKER)) {
        found[relative(root, path)] = fs.readFileSync(path, 'utf8');
      }
    }
  };

  walk(root);

  return found;
}

/** `content` without the `IamBadge` field-schema lines, emptied objects collapsed to `{}`. */
function withoutBadge(content: string): string {
  return content
    .replaceAll(/\n.*IamBadgeFieldSchema.*/g, '')
    .replaceAll(/\{\s*\}/g, '{}');
}

async function generateBoth(schema: ModuleDefinitionSchema): Promise<void> {
  await generateBackModule(generationContext('back', schema));
  await generateFrontModule(generationContext('front', schema));
}

describe('catalyst generate and project.composition.ts', () => {
  describe('catalyst generate registers modules in project.composition.ts', function () {
    this.timeout(120_000);

    let originalCwd: string;
    let project: string;

    beforeEach(() => {
      originalCwd = process.cwd();
      project = fs.mkdtempSync(
        join(tmpdir(), 'aurora-generate-project-composition-'),
      );
      renderScaffold(TEMPLATES, project, '0.0.0-test', basename(project));

      process.chdir(project);
    });

    afterEach(() => {
      process.chdir(originalCwd);
      fs.rmSync(project, { force: true, recursive: true });
    });

    it('leaves every generated composition file byte-identical and fills both project files', async () => {
      const before = generatedFiles(project);
      expect(Object.keys(before)).to.include.members([
        'backend/src/app.module.ts',
        'backend/src/@config/drizzle/aurora-drizzle-schema.ts',
        'backend/src/@config/drizzle/aurora-field-schemas.ts',
        'frontend/src/app/domains/admin/routes.ts',
        'frontend/src/app/domains/admin/navigation-data.ts',
      ]);

      await generateBoth(makeSchema('order', 'orders', 'SalesOrder'));

      const after = generatedFiles(project);
      for (const [path, content] of Object.entries(before)) {
        expect(after[path], path).to.equal(content);
      }

      const back = fs.readFileSync(
        join(project, 'backend/src/project.composition.ts'),
        'utf8',
      );
      expect(back).to.contain('SalesModule');
      expect(back).to.contain('...salesSchema');
      expect(back).to.contain('...salesRelations');
      expect(back).to.contain('SalesOrder: SalesOrderFieldSchema');

      const front = fs.readFileSync(
        join(project, 'frontend/src/app/project.composition.ts'),
        'utf8',
      );
      expect(front).to.contain("path: 'sales'");
      expect(front).to.contain('...salesNavigation');
      expect(front).to.contain('...salesIcons');
    });

    it('is idempotent and a second module of the bounded context adds only its own entries', async () => {
      const order = makeSchema('order', 'orders', 'SalesOrder');
      await generateBoth(order);

      const compositions = [
        'backend/src/project.composition.ts',
        'frontend/src/app/project.composition.ts',
      ];
      const read = (): string[] =>
        compositions.map((path) =>
          fs.readFileSync(join(project, path), 'utf8'),
        );
      const once = read();

      await generateBoth(order);
      expect(read()).to.deep.equal(once);

      await generateBoth(makeSchema('invoice', 'invoices', 'SalesInvoice'));
      const [back, front] = read();
      expect(
        back.split('SalesModule').length - 1,
        'SalesModule: import + entry',
      ).to.equal(2);
      expect(back).to.contain('SalesOrder: SalesOrderFieldSchema');
      expect(back).to.contain('SalesInvoice: SalesInvoiceFieldSchema');
      expect(front.split("path: 'sales'").length - 1).to.equal(1);
      expect(front.split('...salesNavigation').length - 1).to.equal(1);
      expect(front.split('...salesIcons').length - 1).to.equal(1);
    });
  });

  describe('catalyst generate registers by the owner of the bounded context (D17)', function () {
    this.timeout(180_000);

    const BACK_PROJECT = 'backend/src/project.composition.ts';
    const FRONT_PROJECT = 'frontend/src/app/project.composition.ts';

    let originalCwd: string;
    let owners: PackageOwnedBoundedContexts;
    let project: string;

    const read = (path: string): string =>
      fs.readFileSync(join(project, path), 'utf8');
    /** The generated composition files; per-BC files such as `<bc>.module.ts` are not composition. */
    const compositionFiles = (): Record<string, string> =>
      Object.fromEntries([
        ...BACKEND_COMPOSITION_PATHS.map((path) => [
          `backend/${path}`,
          read(`backend/${path}`),
        ]),
        ...FRONTEND_COMPOSITION_PATHS.map((path) => [
          `frontend/${path}`,
          read(`frontend/${path}`),
        ]),
      ]);

    beforeEach(() => {
      originalCwd = process.cwd();
      project = fs.mkdtempSync(join(tmpdir(), 'aurora-generate-ownership-'));

      const lockfile = {
        cliVersion: '0.0.0-test',
        packages: [{ name: 'identity' }, { name: 'tools' }],
      };
      const catalog = loadTemplatePackageManifests(TEMPLATES);

      renderProject(

        TEMPLATES,

        project,

        lockfile.cliVersion,

        'demo',
        catalog.filter((manifest) => lockfile.packages.some((entry) => entry.name === manifest.name)),
        lockfile.packages,
      );
      owners = resolvePackageOwnedBoundedContexts(catalog, lockfile);

      process.chdir(project);
    });

    afterEach(() => {
      process.chdir(originalCwd);
      fs.rmSync(project, { force: true, recursive: true });
    });

    it('a project module related to a package bounded context generates with no YAML copied by hand', async () => {
      const order = makeSchema('order', 'orders', 'SalesOrder', 'sales', [
        manyToOne('account', 'IamAccount', 'iam/account'),
      ]);

      expect(
        fs.existsSync(join(project, 'blueprint', 'iam', 'account.module.yaml')),
      ).to.equal(true);
      assertRelationshipModulePathsExist(order, project);

      await generateBackModule(generationContext('back', order, owners));
      await generateFrontModule(generationContext('front', order, owners));

      expect(
        fs.existsSync(join(project, 'backend/src/@app/sales/order')),
      ).to.equal(true);
      expect(
        fs.existsSync(
          join(project, 'frontend/src/app/domains/admin/apps/sales/order'),
        ),
      ).to.equal(true);
    });

    it('a relation to a project target absent from blueprint/ still fails', () => {
      const order = makeSchema('order', 'orders', 'SalesOrder', 'sales', [
        manyToOne('customer', 'SalesCustomer', 'sales/customer'),
      ]);

      expect(() => assertRelationshipModulePathsExist(order, project)).to.throw(
        'relationship.modulePath "sales/customer" does not name an existing schema',
      );
    });

    it('a project-owned module with a cross-BC relation writes the override in project.composition.ts only', async () => {
      const before = compositionFiles();
      const order = makeSchema('order', 'orders', 'SalesOrder', 'sales', [
        manyToOne('account', 'IamAccount', 'iam/account'),
      ]);

      await generateBackModule(generationContext('back', order, owners));

      const after = compositionFiles();
      for (const [path, content] of Object.entries(before)) {
        expect(after[path], path).to.equal(content);
      }

      const back = read(BACK_PROJECT);
      expect(back).to.contain(
        "import { defineRelationsPart } from 'drizzle-orm'",
      );
      expect(back).to.match(
        /import \{ iamSchema \} from '@app\/iam\/iam\.relations\.js'/,
      );
      expect(back).to.match(
        /const projectCrossBcRelations = defineRelationsPart\(\s*\{[^}]*\.\.\.projectDrizzleSchema,[^}]*\.\.\.iamSchema/,
      );
      expect(back).to.contain('account: r.one.iamAccount(');
      expect(back).to.contain('...salesRelations.salesOrder.relations');
      expect(back).to.contain(
        '...projectCrossBcRelations.salesOrder.relations',
      );
      expect(back.indexOf('const projectCrossBcRelations')).to.be.lessThan(
        back.indexOf('export const projectDrizzleRelations'),
      );
      expect(back).not.to.contain('IamModule');
    });

    it('the cross-BC override is idempotent', async () => {
      const order = makeSchema('order', 'orders', 'SalesOrder', 'sales', [
        manyToOne('account', 'IamAccount', 'iam/account'),
      ]);

      await generateBackModule(generationContext('back', order, owners));
      const once = read(BACK_PROJECT);
      await generateBackModule(generationContext('back', order, owners));

      expect(read(BACK_PROJECT)).to.equal(once);
    });

    it('a module the manifest does not declare in a package-owned bounded context registers only its field schema', async () => {
      const backBefore = read(BACK_PROJECT);
      const frontBefore = read(FRONT_PROJECT);
      const generatedBefore = compositionFiles();
      const badge = makeSchema('badge', 'badges', 'IamBadge', 'iam');

      await generateBackModule(generationContext('back', badge, owners));
      await generateFrontModule(generationContext('front', badge, owners));

      const back = read(BACK_PROJECT);
      expect(back).to.contain('IamBadge: IamBadgeFieldSchema');
      expect(back).not.to.contain('IamModule');
      expect(back).not.to.contain('iamSchema');
      expect(back).not.to.contain('iamRelations');
      expect(withoutBadge(back)).to.equal(withoutBadge(backBefore));
      expect(read(FRONT_PROJECT)).to.equal(frontBefore);

      const generatedAfter = compositionFiles();
      for (const [path, content] of Object.entries(generatedBefore)) {
        expect(generatedAfter[path], path).to.equal(content);
      }
    });

    it('a module the manifest declares in a package-owned bounded context changes no composition file', async () => {
      const backBefore = read(BACK_PROJECT);
      const frontBefore = read(FRONT_PROJECT);
      const generatedBefore = compositionFiles();
      const tag = makeSchema('tag', 'tags', 'IamTag', 'iam');

      await generateBackModule(generationContext('back', tag, owners));
      await generateFrontModule(generationContext('front', tag, owners));

      expect(read(BACK_PROJECT)).to.equal(backBefore);
      expect(read(FRONT_PROJECT)).to.equal(frontBefore);
      expect(compositionFiles()).to.deep.equal(generatedBefore);
    });

    it('skips a cross-BC relation whose owner is package-owned and names its manifest', async () => {
      const lines: string[] = [];
      const originalLog = console.log;
      console.log = (...args: unknown[]): void => {
        lines.push(format(...args));
      };

      try {
        const badge = makeSchema('badge', 'badges', 'IamBadge', 'iam', [
          manyToOne('keyValue', 'ToolsKeyValue', 'tools/key-value'),
        ]);
        await generateBackModule(generationContext('back', badge, owners));
      } finally {
        console.log = originalLog;
      }

      expect(read(BACK_PROJECT)).not.to.contain('projectCrossBcRelations');
      expect(lines.join('\n')).to.match(
        /CROSS-BC RELATION SKIPPED[\s\S]*iam\/badge\.keyValue[\s\S]*"identity"/,
      );
    });
  });
});
