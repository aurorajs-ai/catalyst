/**
 * Backend `tools` and `identity` installers, end to end against a temp backend workspace.
 * The helpers have their own suites (`package-helpers.*.test.ts`); what is pinned here is what
 * only the installers decide: which helpers they call, in which order, and that installing
 * `tools` then `identity` converges on one wiring.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { IndentationText, Project, QuoteKind } from 'ts-morph';
import { NewLineKind } from 'typescript';

import type { PackageInstallerContext } from '../../../src/generator/packages/package-installer.js';

import { CodeWriter } from '../../../src/generator/engine/code-writer/code-writer.js';
import installIdentity from '../../../src/generator/packages/installers/identity.js';
import installTools from '../../../src/generator/packages/installers/tools.js';

const BRIDGES_MODULE = `import { Global, Module } from '@nestjs/common';

@Global()
@Module({
  imports: [],
  providers: [
],
  exports: [
],
})
export class BridgesModule {}
`;

describe('backend installers — tools and identity', () => {
  let root: string;
  let originalCwd: string;
  let backendDir: string;
  let execCalls: string[];

  const src = (...segments: string[]) => join(backendDir, 'src', ...segments);
  const read = (...segments: string[]) => fs.readFileSync(src(...segments), 'utf8');

  function write(content: string, ...segments: string[]): void {
    fs.mkdirSync(join(src(...segments), '..'), { recursive: true });
    fs.writeFileSync(src(...segments), content, 'utf8');
  }

  function buildContext(): PackageInstallerContext {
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
    return {
      codeWriterFor: (boundedContextName: string) =>
        new CodeWriter({
          aggregateName: '',
          apiDirectory: 'api',
          appDirectory: '@app',
          boundedContextName,
          hasI18n: false,
          moduleName: '',
          moduleNames: '',
          srcDirectory: 'backend/src',
        }),
      cwd: backendDir,
      async exec(cmd: string, args: string[]) {
        execCalls.push([cmd, ...args].join(' '));
      },
      async install() {},
      project,
      sourceFile: (...segments: string[]) => project.addSourceFileAtPath(src(...segments)),
    };
  }

  function arrayTexts(propertyName: string): string[] {
    const project = new Project({ skipAddingFilesFromTsConfig: true });
    const sf = project.addSourceFileAtPath(src('@bridges', 'bridges.module.ts'));
    const args = sf
      .getClass('BridgesModule')!
      .getDecorator('Module')!
      .getArguments()[0] as import('ts-morph').ObjectLiteralExpression;
    const prop = args.getProperty(propertyName) as import('ts-morph').PropertyAssignment;
    return (prop.getInitializer() as import('ts-morph').ArrayLiteralExpression)
      .getElements()
      .map((el) => el.getText().trim());
  }

  beforeEach(() => {
    originalCwd = process.cwd();
    root = fs.mkdtempSync(join(tmpdir(), 'aurora-back-installers-'));
    backendDir = join(root, 'backend');
    execCalls = [];
    write(BRIDGES_MODULE, '@bridges', 'bridges.module.ts');
    write(
      `export const auroraDrizzleSchema = {};\n\nexport const auroraDrizzleRelations = {};\n`,
      '@config',
      'drizzle',
      'aurora-drizzle-schema.ts',
    );
    write(
      `import { FieldSchema } from '@aurorajs.dev/core-back';\n\nexport const auroraFieldSchemas: Record<string, FieldSchema[]> = {};\n`,
      '@config',
      'drizzle',
      'aurora-field-schemas.ts',
    );
    fs.writeFileSync(join(backendDir, 'tsconfig.json'), '{}', 'utf8');
    fs.writeFileSync(join(backendDir, '.env'), 'OAUTH_STRATEGY = none # options\n', 'utf8');
    process.chdir(root);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(root, { force: true, recursive: true });
  });

  describe('tools', () => {
    it('wires tools, formats the touched files, then regenerates the GraphQL typings last', async () => {
      await installTools(buildContext());

      expect(read('@bridges', 'bridges.module.ts')).to.include('ToolsModule');
      expect(read('@config', 'drizzle', 'aurora-drizzle-schema.ts')).to.include('...toolsSchema');
      expect(execCalls, 'a format pass and the typings run').to.have.length(2);
      expect(execCalls[0]).to.match(/^npx prettier --write /);
      expect(execCalls[0]).to.include('src/@bridges/bridges.module.ts');
      expect(execCalls[0]).to.include('src/@bridges/providers/index.ts');
      expect(execCalls[0]).to.include('src/@config/drizzle/aurora-drizzle-schema.ts');
      expect(execCalls[0]).to.include('src/@config/drizzle/aurora-field-schemas.ts');
      expect(execCalls[1]).to.equal('npx ts-node generate-typings');
    });

    it('does not touch app.module.ts: ToolsModule goes through BridgesModule only', async () => {
      write("import { Module } from '@nestjs/common';\n@Module({ imports: [] })\nexport class AppModule {}\n", 'app.module.ts');
      const before = read('app.module.ts');

      await installTools(buildContext());

      expect(read('app.module.ts')).to.equal(before);
    });
  });

  describe('identity', () => {
    it('wires the three identity bridges and the four tools bridges, with no seeder bridge', async () => {
      await installIdentity(buildContext());

      const text = read('@bridges', 'bridges.module.ts');
      for (const name of [
        'IamModule',
        'OAuthModule',
        'ToolsModule',
        'iamClientReaderBridge',
        'credentialVerifierBridge',
        'accountLoaderBridge',
        'toolsKeyValueConfigBridge',
        'toolsCustomFieldEntityRegistrarBridge',
        'TOOLS_KEY_VALUE_CONFIG',
        'IAM_CLIENT_READER',
      ]) {
        expect(text, name).to.include(name);
      }

      // `tools-key-value-seeder` is legitimate: only the two IAM seeder entries are gone.
      expect(text).to.not.match(/IAM_(BOUNDED_CONTEXT|PERMISSION)_SEEDER|iam(BoundedContext|Permission)SeederBridge/);
    });

    it('registers the three identity bridge files and the four tools ones in the providers barrel', async () => {
      await installIdentity(buildContext());

      const lines = read('@bridges', 'providers', 'index.ts')
        .split('\n')
        .filter((l) => l.startsWith('export'));
      expect(lines).to.have.length(7);
      expect(lines).to.include("export * from './iam-client-reader.bridge.js';");
      expect(lines).to.include("export * from './tools-key-value-seeder.bridge.js';");
    });

    it('runs the typings regeneration after every wiring and format step', async () => {
      await installIdentity(buildContext());

      expect(execCalls.at(-1)).to.equal('npx ts-node generate-typings');
      expect(execCalls[0]).to.match(/^npx prettier --write /);
    });
  });

  describe('tools then identity', () => {
    it('converges on one wiring: the tools entries appear exactly once', async () => {
      await installTools(buildContext());
      await installIdentity(buildContext());

      expect(arrayTexts('providers').filter((t) => t === 'toolsKeyValueConfigBridge')).to.have.length(1);
      expect(arrayTexts('imports').filter((t) => t === 'ToolsModule')).to.have.length(1);
      expect(arrayTexts('exports').filter((t) => t === 'TOOLS_KEY_VALUE_CONFIG')).to.have.length(1);
      const barrel = read('@bridges', 'providers', 'index.ts');
      expect(barrel.match(/tools-key-value-config\.bridge/g) ?? []).to.have.length(1);
      expect(barrel).to.include('account-loader.bridge');
      expect(read('@config', 'drizzle', 'aurora-drizzle-schema.ts').match(/\.\.\.toolsSchema/g)).to
        .have.length(1);
    });
  });
});
