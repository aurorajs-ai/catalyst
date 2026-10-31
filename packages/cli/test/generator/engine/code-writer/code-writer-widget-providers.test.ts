/**
 * Tests for `CodeWriter.registerWidgetProviders` against a copy of the REAL scaffold
 * `aurora-widget.providers.ts`, so the registration is exercised on the shape an application ships.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { CodeWriter } from '../../../../src/generator/engine/code-writer/code-writer.js';

const TEMPLATE_APP = join(
  dirname(fileURLToPath(import.meta.url)),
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
);

const AGGREGATOR = 'aurora-widget.providers.ts';

const count = (text: string, pattern: RegExp): number => (text.match(pattern) ?? []).length;

function makeCodeWriter(): CodeWriter {
  return new CodeWriter({
    aggregateName: 'IamUser',
    apiDirectory: 'app/@api',
    appDirectory: 'app/@app',
    boundedContextName: 'iam',
    hasI18n: false,
    moduleName: 'user',
    moduleNames: 'users',
    srcDirectory: 'src',
  });
}

const register = (bc: string) => makeCodeWriter().registerWidgetProviders('src', bc);

const rejection = async (bc: string): Promise<string> => {
  try {
    await register(bc);
  } catch (error) {
    return String(error);
  }

  return '';
};

describe('CodeWriter.registerWidgetProviders', () => {
  let root: string;
  let originalCwd: string;

  const aggregatorPath = () => join(root, 'src', 'app', AGGREGATOR);
  const read = () => fs.readFileSync(aggregatorPath(), 'utf8');

  beforeEach(() => {
    root = fs.mkdtempSync(join(tmpdir(), 'aurora-front-widgets-'));
    fs.writeFileSync(
      join(root, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: { module: 'ESNext', moduleResolution: 'NodeNext', target: 'ES2022' },
      }),
      'utf8',
    );
    fs.mkdirSync(dirname(aggregatorPath()), { recursive: true });
    fs.copyFileSync(join(TEMPLATE_APP, AGGREGATOR), aggregatorPath());
    originalCwd = process.cwd();
    process.chdir(root);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(root, { force: true, recursive: true });
  });

  it('adds the BC widgets import and spread to the scaffold aggregator', async () => {
    await register('reporting');

    const text = read();
    expect(text).to.match(
      /import \{ reportingWidgetProviders \} from '\.\/domains\/admin\/apps\/reporting\/widgets\/reporting\.widgets'/,
    );
    expect(count(text, /\.\.\.reportingWidgetProviders/g)).to.equal(1);
  });

  it('derives a camelCase provider name from a kebab-case BC', async () => {
    await register('o-auth');

    const text = read();
    expect(text).to.match(
      /import \{ oAuthWidgetProviders \} from '\.\/domains\/admin\/apps\/o-auth\/widgets\/o-auth\.widgets'/,
    );
    expect(count(text, /\.\.\.oAuthWidgetProviders/g)).to.equal(1);
  });

  it('leaves the file byte-identical on a second call', async () => {
    await register('queue-manager');
    const first = read();

    await register('queue-manager');

    expect(read()).to.equal(first);
  });

  it('keeps the existing entries, in order, and appends the new one', async () => {
    await register('iam');
    await register('reporting');

    const text = read();
    const iam = text.indexOf('...iamWidgetProviders');
    const reporting = text.indexOf('...reportingWidgetProviders');
    expect(iam).to.be.greaterThan(-1);
    expect(reporting).to.be.greaterThan(iam);
  });

  it('throws naming the file when the aggregator does not exist', async () => {
    fs.rmSync(aggregatorPath());

    expect(await rejection('iam')).to.contain(AGGREGATOR);
  });

  it('throws naming the file and the variable when auroraWidgetProviders is missing', async () => {
    fs.writeFileSync(aggregatorPath(), 'export const somethingElse = [];\n', 'utf8');

    expect(await rejection('iam')).to.match(
      /auroraWidgetProviders.*aurora-widget\.providers\.ts|aurora-widget\.providers\.ts.*auroraWidgetProviders/s,
    );
  });

  it('leaves an ignored-file aggregator byte-identical and does not throw', async () => {
    const ignored = '// ignored file\nexport const somethingElse = [];\n';
    fs.writeFileSync(aggregatorPath(), ignored, 'utf8');

    expect(await rejection('iam')).to.equal('');
    expect(read()).to.equal(ignored);
  });
});
