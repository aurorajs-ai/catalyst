/**
 * Frontend `business-partner-portal` installer against the REAL scaffold template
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
import installBusinessPartnerPortal from '../../../src/generator/packages/installers/front/business-partner-portal.js';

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

describe('frontend installer — business-partner-portal', () => {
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
    root = fs.mkdtempSync(join(tmpdir(), 'aurora-front-business-partner-portal-'));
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
    await installBusinessPartnerPortal(buildContext());

    const routes = read('domains', 'admin', 'routes.ts');
    expect(count(routes, /path: 'business-partner-portal'/g)).to.equal(1);
    expect(routes).to.include("import('./apps/business-partner-portal/business-partner-portal.routes')");
    expect(routes).to.include('m.businessPartnerPortalRoutes');
  });

  it('adds the sidebar navigation and registers the icons aggregator', async () => {
    await installBusinessPartnerPortal(buildContext());

    const navigation = read('domains', 'admin', 'navigation-data.ts');
    expect(count(navigation, /\.\.\.businessPartnerPortalNavigation/g)).to.equal(1);
    expect(navigation).to.include("from './apps/business-partner-portal'");

    const navMain = read('domains', 'admin', 'layout', 'sidebar', 'nav-main.ts');
    expect(count(navMain, /\.\.\.businessPartnerPortalIcons/g)).to.equal(1);
    expect(navMain).to.include('apps/business-partner-portal/business-partner-portal-icons.providers');
  });

  it('formats the three shared files it touched', async () => {
    await installBusinessPartnerPortal(buildContext());

    expect(execCalls).to.have.length(1);
    expect(execCalls[0]).to.match(/prettier --write /);
    for (const file of ['routes.ts', 'navigation-data.ts', 'nav-main.ts']) {
      expect(execCalls[0], file).to.include(file);
    }
  });

  it('leaves the shared files byte-identical on a second run', async () => {
    await installBusinessPartnerPortal(buildContext());
    const first = SHARED_FILES.map((segments) => read(...segments));

    await installBusinessPartnerPortal(buildContext());

    expect(SHARED_FILES.map((segments) => read(...segments))).to.deep.equal(first);
  });

  it('fails the install when a wiring step throws instead of swallowing it', async () => {
    const ctx = buildContext();
    const failing: FrontPackageInstallerContext = {
      ...ctx,
      codeWriterFor(bc: string) {
        const writer = ctx.codeWriterFor(bc);
        writer.registerFrontNavigation = async () => {
          throw new Error('navigation boom');
        };

        return writer;
      },
    };

    let caught: unknown;
    try {
      await installBusinessPartnerPortal(failing);
    } catch (error) {
      caught = error;
    }

    expect(caught).to.be.instanceOf(Error);
    expect((caught as Error).message).to.equal('navigation boom');
  });

  it('says in its message that the package requires identity, common and fiscal', async () => {
    const message = await installBusinessPartnerPortal(buildContext());

    expect(message).to.match(/requires identity/i);
    expect(message).to.include('catalyst add common');
    expect(message).to.include('catalyst add fiscal');
  });
});
