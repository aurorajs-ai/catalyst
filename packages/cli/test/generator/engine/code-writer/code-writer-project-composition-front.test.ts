/**
 * The frontend registrations of `catalyst generate` land in the developer-owned
 * `src/app/project.composition.ts` (standardize-bc-packaging-and-install, task 5.14): the route in
 * `projectRoutes`, the navigation spread in `projectNavigation.navMain` and the icons spread in
 * `projectNavigationIcons`, each once per bounded context.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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
    'frontend',
    'application',
    'src',
    'app',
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
  const root = fs.mkdtempSync(path.join(tmpdir(), 'code-writer-project-composition-front-'));
  const srcDir = path.join(root, 'src');
  const compositionPath = path.join(srcDir, 'app', 'project.composition.ts');
  fs.mkdirSync(path.dirname(compositionPath), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: { module: 'ESNext', moduleResolution: 'NodeNext', target: 'ES2022' },
    }),
    'utf8',
  );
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
    apiDirectory: 'app/@api',
    appDirectory: 'app/@app',
    boundedContextName,
    hasI18n: false,
    moduleName: 'order',
    moduleNames: 'orders',
    packageOwnedBoundedContexts: new Map(),
    srcDirectory: path.relative(process.cwd(), srcDir),
  });
}

const count = (text: string, needle: string): number => text.split(needle).length - 1;

describe('CodeWriter — frontend project.composition.ts registrations', () => {
  let sandbox: Sandbox;

  beforeEach(() => {
    sandbox = makeSandbox();
  });

  afterEach(() => {
    sandbox.cleanup();
  });

  const read = (): string => fs.readFileSync(sandbox.compositionPath, 'utf8');

  describe('registerBcRouteInProjectComposition', () => {
    it('adds the lazy route of the bounded context to projectRoutes', async () => {
      await makeCodeWriter(sandbox.srcDir).registerBcRouteInProjectComposition();

      const written = read();
      expect(written).to.contain("path: 'sales'");
      expect(written).to.contain("import('./domains/admin/apps/sales/sales.routes')");
      expect(written).to.contain('m.salesRoutes');
    });

    it('is byte-identical on a second run and a second BC adds only its own route', async () => {
      await makeCodeWriter(sandbox.srcDir).registerBcRouteInProjectComposition();
      const once = read();

      await makeCodeWriter(sandbox.srcDir).registerBcRouteInProjectComposition();
      expect(read()).to.equal(once);

      await makeCodeWriter(sandbox.srcDir, 'billing').registerBcRouteInProjectComposition();
      const twoBcs = read();
      expect(count(twoBcs, "path: 'sales'")).to.equal(1);
      expect(count(twoBcs, "path: 'billing'")).to.equal(1);
    });
  });

  describe('registerBcNavigationInProjectComposition', () => {
    it('spreads the navigation into navMain and imports it from the BC barrel', async () => {
      await makeCodeWriter(sandbox.srcDir).registerBcNavigationInProjectComposition();

      const written = read();
      expect(written).to.contain("import { salesNavigation } from './domains/admin/apps/sales';");
      expect(written).to.match(/navMain: \[\s*\.\.\.salesNavigation,?\s*\]/);
      expect(written).to.match(/projects: \[\]/);
    });

    it('is byte-identical on a second run and a second BC adds only its own spread', async () => {
      await makeCodeWriter(sandbox.srcDir).registerBcNavigationInProjectComposition();
      const once = read();

      await makeCodeWriter(sandbox.srcDir).registerBcNavigationInProjectComposition();
      expect(read()).to.equal(once);

      await makeCodeWriter(sandbox.srcDir, 'billing').registerBcNavigationInProjectComposition();
      const twoBcs = read();
      expect(count(twoBcs, '...salesNavigation')).to.equal(1);
      expect(count(twoBcs, '...billingNavigation')).to.equal(1);
    });
  });

  describe('registerBcNavigationInProjectComposition — spread already in another section', () => {
    it('registers nothing when the spread already sits in the projects section', async () => {
      const seeded = SCAFFOLD_PROJECT_COMPOSITION.replace(
        /projects: \[\]/,
        'projects: [...salesNavigation]',
      );
      expect(seeded).to.not.equal(SCAFFOLD_PROJECT_COMPOSITION);
      fs.writeFileSync(sandbox.compositionPath, seeded, 'utf8');

      await makeCodeWriter(sandbox.srcDir).registerBcNavigationInProjectComposition();

      expect(read()).to.equal(seeded);
    });
  });

  describe('registerBcIconsInProjectComposition', () => {
    it('spreads the icons into projectNavigationIcons and imports them from the BC aggregator', async () => {
      await makeCodeWriter(sandbox.srcDir).registerBcIconsInProjectComposition();

      const written = read();
      expect(written).to.contain(
        "import { salesIcons } from './domains/admin/apps/sales/sales-icons.providers';",
      );
      expect(written).to.match(/projectNavigationIcons[^=]*= \{\s*\.\.\.salesIcons,?\s*\};/);
    });

    it('is byte-identical on a second run and a second BC adds only its own spread', async () => {
      await makeCodeWriter(sandbox.srcDir).registerBcIconsInProjectComposition();
      const once = read();

      await makeCodeWriter(sandbox.srcDir).registerBcIconsInProjectComposition();
      expect(read()).to.equal(once);

      await makeCodeWriter(sandbox.srcDir, 'billing').registerBcIconsInProjectComposition();
      const twoBcs = read();
      expect(count(twoBcs, '...salesIcons')).to.equal(1);
      expect(count(twoBcs, '...billingIcons')).to.equal(1);
    });
  });

  it('fails naming the file when project.composition.ts does not exist', async () => {
    fs.rmSync(sandbox.compositionPath);

    let message = '';
    try {
      await makeCodeWriter(sandbox.srcDir).registerBcRouteInProjectComposition();
    } catch (error) {
      message = (error as Error).message;
    }

    expect(message).to.contain('project.composition.ts');
  });
});
