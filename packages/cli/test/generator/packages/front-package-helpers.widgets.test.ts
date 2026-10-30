/**
 * Tests for `registerWidgetProviders` (front-package-helpers.ts) against a copy of the REAL scaffold
 * `aurora-widget.providers.ts`, so the registration is exercised on the shape an application ships.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { IndentationText, Project, QuoteKind } from 'ts-morph';
import { NewLineKind } from 'typescript';

import type { FrontPackageInstallerContext } from '../../../src/generator/packages/front-package-installer.js';

import { registerWidgetProviders } from '../../../src/generator/packages/front-package-helpers.js';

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

const AGGREGATOR = 'aurora-widget.providers.ts';

const count = (text: string, pattern: RegExp): number => (text.match(pattern) ?? []).length;

describe('frontend widget registration helper', () => {
  let root: string;
  let frontendDir: string;

  const aggregatorPath = () => join(frontendDir, 'src', 'app', AGGREGATOR);
  const read = () => fs.readFileSync(aggregatorPath(), 'utf8');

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
    return {
      codeWriterFor() {
        throw new Error('codeWriterFor is not used by registerWidgetProviders');
      },
      cwd: frontendDir,
      async exec() {},
      project,
      sourceFile: (...segments: string[]) =>
        project.addSourceFileAtPath(join(frontendDir, 'src', ...segments)),
      srcDirectory: 'frontend/src',
    };
  }

  beforeEach(() => {
    root = fs.mkdtempSync(join(tmpdir(), 'aurora-front-widgets-'));
    frontendDir = join(root, 'frontend');
    fs.mkdirSync(dirname(aggregatorPath()), { recursive: true });
    fs.copyFileSync(join(TEMPLATE_APP, AGGREGATOR), aggregatorPath());
  });

  afterEach(() => {
    fs.rmSync(root, { force: true, recursive: true });
  });

  it('adds the BC widgets import and spread to the scaffold aggregator', () => {
    registerWidgetProviders(buildContext(), 'reporting');

    const text = read();
    expect(text).to.match(
      /import \{ reportingWidgetProviders \} from '\.\/domains\/admin\/apps\/reporting\/widgets\/reporting\.widgets'/,
    );
    expect(count(text, /\.\.\.reportingWidgetProviders/g)).to.equal(1);
  });

  it('derives a camelCase provider name from a kebab-case BC', () => {
    registerWidgetProviders(buildContext(), 'o-auth');

    const text = read();
    expect(text).to.match(
      /import \{ oAuthWidgetProviders \} from '\.\/domains\/admin\/apps\/o-auth\/widgets\/o-auth\.widgets'/,
    );
    expect(count(text, /\.\.\.oAuthWidgetProviders/g)).to.equal(1);
  });

  it('leaves the file byte-identical on a second call', () => {
    registerWidgetProviders(buildContext(), 'queue-manager');
    const first = read();

    registerWidgetProviders(buildContext(), 'queue-manager');

    expect(read()).to.equal(first);
  });

  it('keeps the existing entries, in order, and appends the new one', () => {
    registerWidgetProviders(buildContext(), 'iam');
    registerWidgetProviders(buildContext(), 'reporting');

    const text = read();
    const iam = text.indexOf('...iamWidgetProviders');
    const reporting = text.indexOf('...reportingWidgetProviders');
    expect(iam).to.be.greaterThan(-1);
    expect(reporting).to.be.greaterThan(iam);
  });

  it('throws naming the file when the aggregator does not exist', () => {
    fs.rmSync(aggregatorPath());

    expect(() => registerWidgetProviders(buildContext(), 'iam')).to.throw(AGGREGATOR);
  });

  it('throws naming the file and the variable when auroraWidgetProviders is missing', () => {
    fs.writeFileSync(aggregatorPath(), 'export const somethingElse = [];\n', 'utf8');

    expect(() => registerWidgetProviders(buildContext(), 'iam')).to.throw(
      /auroraWidgetProviders.*aurora-widget\.providers\.ts|aurora-widget\.providers\.ts.*auroraWidgetProviders/s,
    );
  });
});
