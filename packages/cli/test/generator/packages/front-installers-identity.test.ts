/**
 * Frontend `identity` installer against the REAL scaffold template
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
import installIdentity from '../../../src/generator/packages/installers/front/identity.js';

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
  ['domains', 'admin', 'layout', 'layout.component.ts'],
  ['aurora-widget.providers.ts'],
  ['aurora.provider.ts'],
];

const count = (text: string, pattern: RegExp): number => (text.match(pattern) ?? []).length;

describe('frontend installer — identity', () => {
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
    root = fs.mkdtempSync(join(tmpdir(), 'aurora-front-identity-'));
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

  it('registers the iam and o-auth widgets, and none for tools', async () => {
    await installIdentity(buildContext());

    const providers = read('aurora-widget.providers.ts');
    expect(count(providers, /import \{ iamWidgetProviders \}/g)).to.equal(1);
    expect(count(providers, /\.\.\.iamWidgetProviders/g)).to.equal(1);
    expect(count(providers, /import \{ oAuthWidgetProviders \}/g)).to.equal(1);
    expect(count(providers, /\.\.\.oAuthWidgetProviders/g)).to.equal(1);
    expect(providers).to.not.match(/toolsWidgetProviders/);
  });

  it('formats the widget aggregator it touched', async () => {
    await installIdentity(buildContext());

    expect(execCalls).to.have.length(1);
    expect(execCalls[0]).to.include('aurora-widget.providers.ts');
  });

  it('leaves the shared files byte-identical on a second run', async () => {
    await installIdentity(buildContext());
    const first = SHARED_FILES.map((segments) => read(...segments));

    await installIdentity(buildContext());

    expect(SHARED_FILES.map((segments) => read(...segments))).to.deep.equal(first);
  });

  it('fails the install, instead of warning, when the widget aggregator is missing', async () => {
    fs.rmSync(app('aurora-widget.providers.ts'));

    let caught: unknown;
    try {
      await installIdentity(buildContext());
    } catch (error) {
      caught = error;
    }

    expect(caught).to.be.instanceOf(Error);
    expect((caught as Error).message).to.include('aurora-widget.providers.ts');
  });
});
