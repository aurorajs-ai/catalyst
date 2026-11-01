/**
 * Tests for the frontend Tools wiring: `wireToolsFrontend` (front-package-helpers.ts) and its two
 * callers, the frontend `tools` and `identity` installers.
 *
 * The four shared files are copied from the REAL scaffold template
 * (`src/templates/frontend/application`), so the wiring is exercised against the shape an
 * application actually ships — notably an `aurora.provider.ts` that carries no
 * `CustomFieldCatalogService` binding, because the packager strips it.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { IndentationText, Project, QuoteKind } from 'ts-morph';
import { NewLineKind } from 'typescript';

import type { FrontPackageInstallerContext } from '../../../src/generator/packages/front-package-installer.js';

import { API_CONTAINER, APP_CONTAINER } from '../../../src/generator/domain/config.js';
import { CodeWriter } from '../../../src/generator/engine/code-writer/code-writer.js';
import { wireToolsFrontend } from '../../../src/generator/packages/front-package-helpers.js';
import installIdentity from '../../../src/generator/packages/installers/front/identity.js';
import installTools from '../../../src/generator/packages/installers/front/tools.js';

const TEMPLATE_APP = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  '..',
  'src',
  'templates',
  'frontend',
  'application',
  'src',
  'app',
);

const SHARED_FILES = [
  ['aurora.provider.ts'],
  ['aurora-widget.providers.ts'],
  ['domains', 'admin', 'routes.ts'],
  ['domains', 'admin', 'navigation-data.ts'],
  ['domains', 'admin', 'layout', 'sidebar', 'nav-main.ts'],
  ['domains', 'admin', 'layout', 'layout.component.ts'],
];

const count = (text: string, pattern: RegExp): number => (text.match(pattern) ?? []).length;

describe('frontend tools wiring', () => {
  let root: string;
  let originalCwd: string;
  let frontendDir: string;
  let execCalls: string[];

  const app = (...segments: string[]) => join(frontendDir, 'src', 'app', ...segments);
  const read = (...segments: string[]) => fs.readFileSync(app(...segments), 'utf8');

  function buildContext(): FrontPackageInstallerContext {
    // The settings the real installer contexts use (single quotes, no trailing commas).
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
    const srcDirectory = 'frontend/src';
    return {
      codeWriterFor: (boundedContextName: string) =>
        new CodeWriter({
          aggregateName: '',
          apiDirectory: API_CONTAINER.replace('@', ''),
          appDirectory: APP_CONTAINER,
          boundedContextName,
          hasI18n: false,
          moduleName: '',
          moduleNames: '',
          srcDirectory,
        }),
      cwd: frontendDir,
      async exec(cmd: string, args: string[]) {
        execCalls.push([cmd, ...args].join(' '));
      },
      project,
      sourceFile: (...segments: string[]) =>
        project.addSourceFileAtPath(join(frontendDir, 'src', ...segments)),
      srcDirectory,
    };
  }

  function expectToolsWiredOnce(): void {
    const routes = read('domains', 'admin', 'routes.ts');
    expect(count(routes, /path: 'tools'/g), 'tools route').to.equal(1);

    const navigation = read('domains', 'admin', 'navigation-data.ts');
    expect(count(navigation, /\.\.\.toolsNavigation/g), 'toolsNavigation spread').to.equal(1);
    expect(count(navigation, /from '\.\/apps\/tools'/g), 'toolsNavigation import').to.equal(1);

    const navMain = read('domains', 'admin', 'layout', 'sidebar', 'nav-main.ts');
    expect(count(navMain, /\.\.\.toolsIcons/g), 'toolsIcons spread').to.equal(1);

    const layout = read('domains', 'admin', 'layout', 'layout.component.ts');
    expect(count(layout, /<au-tools-assistant-chat \/>/g), 'chat mount').to.equal(1);
    expect(count(layout, /^\s+ToolsAssistantChat,?$/gm), 'chat in imports').to.equal(1);
    expect(
      count(layout, /import \{ ToolsAssistantChat \} from '\.\.\/apps\/tools\/assistant'/g),
      'chat import',
    ).to.equal(1);
    expect(layout).to.include('<au-manual-help-panel />');

    const provider = read('aurora.provider.ts');
    expect(
      count(provider, /provide: CustomFieldCatalogService, useClass: CustomFieldCatalogToolsAdapter/g),
      'CustomFieldCatalogService binding',
    ).to.equal(1);
    expect(
      count(
        provider,
        /from '@aurora\/components\/custom-field-capture-form\/custom-field-catalog\.service'/g,
      ),
      'port import',
    ).to.equal(1);
    expect(
      count(
        provider,
        /from '\.\/domains\/admin\/apps\/tools\/custom-field-definition\/data-access\/custom-field-catalog\.adapter'/g,
      ),
      'adapter import',
    ).to.equal(1);
  }

  beforeEach(() => {
    originalCwd = process.cwd();
    root = fs.mkdtempSync(join(tmpdir(), 'aurora-wire-tools-front-'));
    frontendDir = join(root, 'frontend');
    execCalls = [];
    for (const segments of SHARED_FILES) {
      fs.mkdirSync(dirname(app(...segments)), { recursive: true });
      fs.copyFileSync(join(TEMPLATE_APP, ...segments), app(...segments));
    }

    fs.writeFileSync(join(frontendDir, 'tsconfig.json'), '{}', 'utf8');
    process.chdir(root);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(root, { force: true, recursive: true });
  });

  describe('wireToolsFrontend', () => {
    it('adds the tools route, the navigation and icons spreads, and the catalog binding', async () => {
      await wireToolsFrontend(buildContext());

      expectToolsWiredOnce();
    });

    it('wires each piece exactly once after two runs', async () => {
      await wireToolsFrontend(buildContext());
      await wireToolsFrontend(buildContext());

      expectToolsWiredOnce();
    });

    it('leaves the four shared files byte-identical on a second run', async () => {
      await wireToolsFrontend(buildContext());
      const first = SHARED_FILES.map((segments) => read(...segments));
      await wireToolsFrontend(buildContext());

      expect(SHARED_FILES.map((segments) => read(...segments))).to.deep.equal(first);
    });

    for (const step of [
      'declareFrontBoundedContext',
      'registerFrontNavigation',
      'registerBcAggregatorInNavMain',
    ] as const) {
      it(`rejects with the error when ${step} throws, instead of warning and resolving`, async () => {
        const ctx = buildContext();
        const realFactory = ctx.codeWriterFor;
        ctx.codeWriterFor = (bc: string) => {
          const writer = realFactory(bc);
          writer[step] = async () => {
            throw new Error(`${step} exploded`);
          };

          return writer;
        };

        let thrown: Error | undefined;
        try {
          await wireToolsFrontend(ctx);
        } catch (error) {
          thrown = error as Error;
        }

        expect(thrown?.message).to.equal(`${step} exploded`);
      });
    }

    it('does not reintroduce a binding the application already carries by hand', async () => {
      const providerPath = app('aurora.provider.ts');
      const handBound = fs
        .readFileSync(providerPath, 'utf8')
        .replace(
          '  provideAuthentication(),',
          "  provideAuthentication(),\n  { provide: CustomFieldCatalogService, useClass: CustomFieldCatalogToolsAdapter },",
        )
        .replace(
          "import { provideApollo }",
          "import { CustomFieldCatalogService } from '@aurora/components/custom-field-capture-form/custom-field-catalog.service';\nimport { CustomFieldCatalogToolsAdapter } from './domains/admin/apps/tools/custom-field-definition/data-access/custom-field-catalog.adapter';\nimport { provideApollo }",
        );
      fs.writeFileSync(providerPath, handBound, 'utf8');

      await wireToolsFrontend(buildContext());

      const provider = read('aurora.provider.ts');
      expect(count(provider, /provide: CustomFieldCatalogService/g)).to.equal(1);
      expect(count(provider, /import \{ CustomFieldCatalogService \}/g)).to.equal(1);
      expect(count(provider, /import \{ CustomFieldCatalogToolsAdapter \}/g)).to.equal(1);
    });
  });

  describe('frontend tools installer', () => {
    it('wires tools alone and formats the shared files it touched', async () => {
      const message = await installTools(buildContext());

      expectToolsWiredOnce();
      expect(read('domains', 'admin', 'routes.ts')).to.not.match(/path: 'iam'|path: 'o-auth'/);
      expect(execCalls.join('\n')).to.include('src/app/aurora.provider.ts');
      expect(message).to.match(/tools/i);
    });

    it('says in its message that the package requires identity', async () => {
      const message = await installTools(buildContext());

      expect(message).to.match(/requires identity/i);
    });

    it('is a no-op on a second run', async () => {
      await installTools(buildContext());
      await installTools(buildContext());

      expectToolsWiredOnce();
    });
  });

  describe('frontend identity installer', () => {
    it('wires iam, o-auth AND tools when tools was never installed', async () => {
      const message = await installIdentity(buildContext());

      const routes = read('domains', 'admin', 'routes.ts');
      expect(count(routes, /path: 'iam'/g), 'iam route').to.equal(1);
      expect(count(routes, /path: 'o-auth'/g), 'o-auth route').to.equal(1);
      expectToolsWiredOnce();
      expect(read('aurora.provider.ts')).to.include('CurrentAccountIamAdapter');
      expect(message).to.match(/tools/i);
    });

    it('wires each piece exactly once after two runs', async () => {
      await installIdentity(buildContext());
      await installIdentity(buildContext());

      expectToolsWiredOnce();
      expect(count(read('aurora.provider.ts'), /useClass: CurrentAccountIamAdapter/g)).to.equal(1);
    });
  });

  describe('tools then identity', () => {
    it('converges on one frontend wiring', async () => {
      await installTools(buildContext());
      await installIdentity(buildContext());

      expectToolsWiredOnce();
      expect(count(read('domains', 'admin', 'routes.ts'), /path: 'iam'/g)).to.equal(1);
    });
  });
});
