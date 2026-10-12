/**
 * Frontend `production-planning` installer against the REAL scaffold template
 * (`src/templates/frontend/application`), so the wiring is exercised against the shape an
 * application actually ships.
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
import installProductionPlanning from '../../../src/generator/packages/installers/front/production-planning.js';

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
  ['domains', 'admin', 'routes.ts'],
  ['domains', 'admin', 'navigation-data.ts'],
  ['domains', 'admin', 'layout', 'sidebar', 'nav-main.ts'],
];

const count = (text: string, pattern: RegExp): number => (text.match(pattern) ?? []).length;

describe('frontend installer — production-planning', () => {
  let root: string;
  let originalCwd: string;
  let frontendDir: string;
  let execCalls: string[];

  const app = (...segments: string[]) => join(frontendDir, 'src', 'app', ...segments);
  const read = (...segments: string[]) => fs.readFileSync(app(...segments), 'utf8');

  function buildContext(): FrontPackageInstallerContext {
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

  beforeEach(() => {
    originalCwd = process.cwd();
    root = fs.mkdtempSync(join(tmpdir(), 'aurora-front-pp-'));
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

  it('routes the BC lazily from the routes it ships', async () => {
    await installProductionPlanning(buildContext());

    const routes = read('domains', 'admin', 'routes.ts');
    expect(count(routes, /path: 'production-planning'/g)).to.equal(1);
    expect(routes).to.include("import('./apps/production-planning/production-planning.routes')");
    expect(routes).to.include('m.productionPlanningRoutes');
  });

  it('adds the sidebar navigation and registers the icons aggregator', async () => {
    await installProductionPlanning(buildContext());

    const navigation = read('domains', 'admin', 'navigation-data.ts');
    expect(count(navigation, /\.\.\.productionPlanningNavigation/g)).to.equal(1);
    expect(navigation).to.include("from './apps/production-planning'");

    const navMain = read('domains', 'admin', 'layout', 'sidebar', 'nav-main.ts');
    expect(count(navMain, /\.\.\.productionPlanningIcons/g)).to.equal(1);
    expect(navMain).to.include('apps/production-planning/production-planning-icons.providers');
  });

  it('formats the three shared files it touched', async () => {
    await installProductionPlanning(buildContext());

    expect(execCalls).to.have.length(1);
    expect(execCalls[0]).to.match(/prettier --write /);
    for (const file of ['routes.ts', 'navigation-data.ts', 'nav-main.ts']) {
      expect(execCalls[0], file).to.include(file);
    }
  });

  it('leaves the shared files byte-identical on a second run', async () => {
    await installProductionPlanning(buildContext());
    const first = SHARED_FILES.map((segments) => read(...segments));

    await installProductionPlanning(buildContext());

    expect(SHARED_FILES.map((segments) => read(...segments))).to.deep.equal(first);
  });

  it('says in its message that the package requires identity', async () => {
    const message = await installProductionPlanning(buildContext());

    expect(message).to.match(/requires identity/i);
  });
});
