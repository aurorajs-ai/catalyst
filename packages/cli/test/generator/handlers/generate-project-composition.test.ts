/**
 * `catalyst generate` on a fresh scaffold registers the new module in the developer-owned
 * `project.composition.ts` of each stack and leaves every `@aurora-catalyst-generated` composition
 * file byte-identical (standardize-bc-packaging-and-install, task 5.14).
 *
 * The scaffold's composition files are still hand-written (task 5.4 replaces them), so the test
 * overlays the generators' empty-set output, which is what a rendered project carries.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { GenerationContext, ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { generateBackendComposition } from '../../../src/generator/domain/backend-composition.js';
import { generateFrontendComposition } from '../../../src/generator/domain/frontend-composition.js';
import { generateBackModule } from '../../../src/generator/handlers/back.handler.js';
import { generateFrontModule } from '../../../src/generator/handlers/front.handler.js';
import { renderScaffold } from '../../../src/generator/handlers/monorepo.handler.js';

const TEMPLATES = join(fileURLToPath(import.meta.url), '..', '..', '..', '..', 'src', 'templates');
const GENERATED_MARKER = '@aurora-catalyst-generated';

function makeSchema(moduleName: string, moduleNames: string, aggregateName: string): ModuleDefinitionSchema {
  return {
    aggregateName,
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
    ],
    boundedContextName: 'sales',
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName,
    moduleNames,
  };
}

function context(scope: 'back' | 'front', schema: ModuleDefinitionSchema): GenerationContext {
  return {
    baseDir: scope === 'back' ? 'backend' : 'frontend',
    flags: { noGraphQLTypes: true },
    lockFiles: [],
    overwrittenFiles: [],
    schema,
    scope,
  };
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

async function generateBoth(schema: ModuleDefinitionSchema): Promise<void> {
  await generateBackModule(context('back', schema));
  await generateFrontModule(context('front', schema));
}

describe('catalyst generate registers modules in project.composition.ts', function () {
  this.timeout(120_000);

  let originalCwd: string;
  let project: string;

  beforeEach(() => {
    originalCwd = process.cwd();
    project = fs.mkdtempSync(join(tmpdir(), 'aurora-generate-project-composition-'));
    renderScaffold(TEMPLATES, project, '0.0.0-test');

    const overlay = (stack: 'backend' | 'frontend', files: Record<string, string>): void => {
      for (const [path, content] of Object.entries(files)) {
        fs.mkdirSync(join(project, stack, path, '..'), { recursive: true });
        fs.writeFileSync(join(project, stack, path), content);
      }
    };

    overlay('backend', generateBackendComposition([]));
    overlay('frontend', generateFrontendComposition([]));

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

    const back = fs.readFileSync(join(project, 'backend/src/project.composition.ts'), 'utf8');
    expect(back).to.contain('SalesModule');
    expect(back).to.contain('...salesSchema');
    expect(back).to.contain('...salesRelations');
    expect(back).to.contain('SalesOrder: SalesOrderFieldSchema');

    const front = fs.readFileSync(join(project, 'frontend/src/app/project.composition.ts'), 'utf8');
    expect(front).to.contain("path: 'sales'");
    expect(front).to.contain('...salesNavigation');
    expect(front).to.contain('...salesIcons');
  });

  it('is idempotent and a second module of the bounded context adds only its own entries', async () => {
    const order = makeSchema('order', 'orders', 'SalesOrder');
    await generateBoth(order);

    const compositions = ['backend/src/project.composition.ts', 'frontend/src/app/project.composition.ts'];
    const read = (): string[] => compositions.map((path) => fs.readFileSync(join(project, path), 'utf8'));
    const once = read();

    await generateBoth(order);
    expect(read()).to.deep.equal(once);

    await generateBoth(makeSchema('invoice', 'invoices', 'SalesInvoice'));
    const [back, front] = read();
    expect(back.split('SalesModule').length - 1, 'SalesModule: import + entry').to.equal(2);
    expect(back).to.contain('SalesOrder: SalesOrderFieldSchema');
    expect(back).to.contain('SalesInvoice: SalesInvoiceFieldSchema');
    expect(front.split("path: 'sales'").length - 1).to.equal(1);
    expect(front.split('...salesNavigation').length - 1).to.equal(1);
    expect(front.split('...salesIcons').length - 1).to.equal(1);
  });
});
