/**
 * The backend registrations of `catalyst generate` land in the developer-owned
 * `src/project.composition.ts` (standardize-bc-packaging-and-install, task 5.14), never in the
 * generated `app.module.ts`, `aurora-drizzle-schema.ts` or `aurora-field-schemas.ts`.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../../src/generator/domain/model.ts';

import { CodeWriter } from '../../../../src/generator/engine/code-writer/code-writer.ts';

const SCAFFOLD_PROJECT_COMPOSITION = fs.readFileSync(
  path.join(
    fileURLToPath(import.meta.url),
    '..',
    '..',
    '..',
    '..',
    '..',
    'src',
    'templates',
    'backend',
    'application',
    'src',
    'project.composition.ts',
  ),
  'utf8',
);

interface Sandbox {
  cleanup: () => void;
  compositionPath: string;
  srcDir: string;
}

function makeSandbox(): Sandbox {
  const root = fs.mkdtempSync(path.join(tmpdir(), 'code-writer-project-composition-back-'));
  const srcDir = path.join(root, 'src');
  fs.mkdirSync(srcDir, { recursive: true });
  fs.writeFileSync(
    path.join(root, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: { module: 'ESNext', moduleResolution: 'NodeNext', target: 'ES2022' },
    }),
    'utf8',
  );

  const compositionPath = path.join(srcDir, 'project.composition.ts');
  fs.writeFileSync(compositionPath, SCAFFOLD_PROJECT_COMPOSITION, 'utf8');

  const originalCwd = process.cwd();
  process.chdir(root);

  return {
    cleanup() {
      process.chdir(originalCwd);
      fs.rmSync(root, { force: true, recursive: true });
    },
    compositionPath,
    srcDir,
  };
}

function makeCodeWriter(srcDir: string, boundedContextName = 'sales'): CodeWriter {
  return new CodeWriter({
    aggregateName: 'SalesOrder',
    apiDirectory: '@api',
    appDirectory: '@app',
    boundedContextName,
    hasI18n: false,
    moduleName: 'order',
    moduleNames: 'orders',
    packageOwnedBoundedContexts: new Map(),
    srcDirectory: path.relative(process.cwd(), srcDir),
  });
}

function makeSchema(
  moduleName: string,
  aggregateName: string,
  hasCustomFields = false,
): Pick<
  ModuleDefinitionSchema,
  'aggregateName' | 'boundedContextName' | 'hasCustomFields' | 'moduleName'
> {
  return { aggregateName, boundedContextName: 'sales', hasCustomFields, moduleName };
}

const count = (text: string, needle: string): number => text.split(needle).length - 1;

describe('CodeWriter — backend project.composition.ts registrations', () => {
  let sandbox: Sandbox;

  beforeEach(() => {
    sandbox = makeSandbox();
  });

  afterEach(() => {
    sandbox.cleanup();
  });

  describe('declareBackBoundedContextModuleInProjectComposition', () => {
    it('adds the module import and the entry of projectModules', async () => {
      await makeCodeWriter(sandbox.srcDir).declareBackBoundedContextModuleInProjectComposition();

      const written = fs.readFileSync(sandbox.compositionPath, 'utf8');
      expect(written).to.match(/import \{ SalesModule \} from '@api\/sales\/sales\.module\.js';/);
      expect(written).to.match(/projectModules[^=]*= \[\s*SalesModule,?\s*\];/);
    });

    it('is byte-identical on a second run and a second BC adds only its own entry', async () => {
      const writer = makeCodeWriter(sandbox.srcDir);
      await writer.declareBackBoundedContextModuleInProjectComposition();
      const once = fs.readFileSync(sandbox.compositionPath, 'utf8');

      await writer.declareBackBoundedContextModuleInProjectComposition();
      expect(fs.readFileSync(sandbox.compositionPath, 'utf8')).to.equal(once);

      await makeCodeWriter(
        sandbox.srcDir,
        'billing',
      ).declareBackBoundedContextModuleInProjectComposition();
      const twoBcs = fs.readFileSync(sandbox.compositionPath, 'utf8');
      expect(twoBcs).to.contain('SalesModule');
      expect(twoBcs).to.contain('BillingModule');
      expect(count(twoBcs, 'SalesModule,')).to.be.at.most(1);
    });

    it('fails naming the file when project.composition.ts does not exist', async () => {
      fs.rmSync(sandbox.compositionPath);

      let message = '';
      try {
        await makeCodeWriter(sandbox.srcDir).declareBackBoundedContextModuleInProjectComposition();
      } catch (error) {
        message = (error as Error).message;
      }

      expect(message).to.contain('project.composition.ts');
    });
  });

  describe('registerBcInProjectDrizzle', () => {
    it('adds the BC schema and relations spreads and one import', async () => {
      await makeCodeWriter(sandbox.srcDir).registerBcInProjectDrizzle('sales');

      const written = fs.readFileSync(sandbox.compositionPath, 'utf8');
      expect(written).to.match(
        /import \{ salesRelations, salesSchema \} from '@app\/sales\/sales\.relations\.js';|import \{ salesSchema, salesRelations \} from '@app\/sales\/sales\.relations\.js';/,
      );
      expect(written).to.match(/projectDrizzleSchema = \{\s*\.\.\.salesSchema,?\s*\};/);
      expect(written).to.match(/projectDrizzleRelations = \{\s*\.\.\.salesRelations,?\s*\};/);
    });

    it('is byte-identical on a second run and a second BC adds only its own spreads', async () => {
      const writer = makeCodeWriter(sandbox.srcDir);
      await writer.registerBcInProjectDrizzle('sales');
      const once = fs.readFileSync(sandbox.compositionPath, 'utf8');

      await writer.registerBcInProjectDrizzle('sales');
      expect(fs.readFileSync(sandbox.compositionPath, 'utf8')).to.equal(once);

      await writer.registerBcInProjectDrizzle('billing');
      const twoBcs = fs.readFileSync(sandbox.compositionPath, 'utf8');
      expect(count(twoBcs, '...salesSchema')).to.equal(1);
      expect(count(twoBcs, '...billingSchema')).to.equal(1);
      expect(count(twoBcs, '...billingRelations')).to.equal(1);
    });
  });

  describe('registerModuleInProjectFieldSchemas', () => {
    it('adds the aggregate entry and its domain sub-barrel import', async () => {
      await makeCodeWriter(sandbox.srcDir).registerModuleInProjectFieldSchemas(
        makeSchema('order', 'SalesOrder'),
      );

      const written = fs.readFileSync(sandbox.compositionPath, 'utf8');
      expect(written).to.contain(
        "import { SalesOrderFieldSchema } from '@app/sales/order/domain/index.js';",
      );
      expect(written).to.match(/projectFieldSchemas[^=]*= \{\s*SalesOrder: SalesOrderFieldSchema,?\s*\};/);
    });

    it('registers the custom-field-value satellite and stays idempotent', async () => {
      const writer = makeCodeWriter(sandbox.srcDir);
      const schema = makeSchema('order', 'SalesOrder', true);
      await writer.registerModuleInProjectFieldSchemas(schema);
      const once = fs.readFileSync(sandbox.compositionPath, 'utf8');

      await writer.registerModuleInProjectFieldSchemas(schema);

      expect(fs.readFileSync(sandbox.compositionPath, 'utf8')).to.equal(once);
      expect(once).to.contain('SalesOrderCustomFieldValue: SalesOrderCustomFieldValueFieldSchema');
    });

    it('a second aggregate adds only its own entry', async () => {
      const writer = makeCodeWriter(sandbox.srcDir);
      await writer.registerModuleInProjectFieldSchemas(makeSchema('order', 'SalesOrder'));
      await writer.registerModuleInProjectFieldSchemas(makeSchema('invoice', 'SalesInvoice'));

      const written = fs.readFileSync(sandbox.compositionPath, 'utf8');
      expect(count(written, 'SalesOrder: SalesOrderFieldSchema')).to.equal(1);
      expect(count(written, 'SalesInvoice: SalesInvoiceFieldSchema')).to.equal(1);
    });
  });

  it('never touches the generated composition files', async () => {
    const generated = {
      '@config/drizzle/aurora-drizzle-schema.ts':
        'export const auroraDrizzleSchema = {};\nexport const auroraDrizzleRelations = {};\n',
      '@config/drizzle/aurora-field-schemas.ts':
        "import { FieldSchema } from '@aurorajs.dev/core-back';\nexport const auroraFieldSchemas: Record<string, FieldSchema[]> = {};\n",
      'app.module.ts': '// generated app module\n',
    };
    for (const [relative, content] of Object.entries(generated)) {
      const filePath = path.join(sandbox.srcDir, relative);
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      fs.writeFileSync(filePath, content, 'utf8');
    }

    const writer = makeCodeWriter(sandbox.srcDir);
    await writer.declareBackBoundedContextModuleInProjectComposition();
    await writer.registerBcInProjectDrizzle('sales');
    await writer.registerModuleInProjectFieldSchemas(makeSchema('order', 'SalesOrder'));

    for (const [relative, content] of Object.entries(generated)) {
      expect(fs.readFileSync(path.join(sandbox.srcDir, relative), 'utf8')).to.equal(content);
    }
  });
});
