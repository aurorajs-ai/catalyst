/**
 * Tests for `wireToolsBackend` in package-helpers.ts — the Tools backend wiring shared by the
 * `tools` and `identity` installers: `bridges.module.ts`, the additive providers barrel and the
 * two Drizzle aggregators. Real files in a temp monorepo, because two of the three targets are
 * patched by the `CodeWriter`, which resolves paths against `process.cwd()`.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { IndentationText, Project, QuoteKind } from 'ts-morph';
import { NewLineKind } from 'typescript';

import type { PackageInstallerContext } from '../../../src/generator/packages/package-installer.js';

import { CodeWriter } from '../../../src/generator/engine/code-writer/code-writer.js';
import { wireToolsBackend } from '../../../src/generator/packages/package-helpers.js';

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

const IDENTITY_PROVIDERS_BARREL = [
  "export * from './account-loader.bridge.js';",
  "export * from './credential-verifier.bridge.js';",
  "export * from './iam-client-reader.bridge.js';",
  '',
].join('\n');

const EMPTY_DRIZZLE_SCHEMA = `export const auroraDrizzleSchema = {};

export const auroraDrizzleRelations = {};
`;

const EMPTY_FIELD_SCHEMAS = `import { FieldSchema } from '@aurorajs.dev/core-back';

export const auroraFieldSchemas: Record<string, FieldSchema[]> = {};
`;

const TOOLS_BRIDGE_CONSTS = [
  'toolsKeyValueConfigBridge',
  'toolsKeyValueSeederBridge',
  'toolsCustomFieldDefinitionReaderBridge',
  'toolsCustomFieldEntityRegistrarBridge',
  'toolsCustomFieldSeederBridge',
  'toolsCustomFieldValueStoreBridge',
  'toolsMailboxInboundBridge',
  'toolsMailboxSenderBridge',
];

const TOOLS_TOKENS = [
  'TOOLS_KEY_VALUE_CONFIG',
  'TOOLS_KEY_VALUE_SEEDER',
  'TOOLS_CUSTOM_FIELD_DEFINITION_READER',
  'TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR',
  'TOOLS_CUSTOM_FIELD_SEEDER',
  'TOOLS_CUSTOM_FIELD_VALUE_STORE',
  'TOOLS_MAILBOX_INBOUND',
  'TOOLS_MAILBOX_SENDER',
];

const TOOLS_AGGREGATES = [
  'ToolsAssistantConversation',
  'ToolsAssistantUsage',
  'ToolsAssistantUsagePolicy',
  'ToolsCustomFieldDefinition',
  'ToolsCustomFieldEntity',
  'ToolsCustomFieldGroup',
  'ToolsCustomFieldOption',
  'ToolsKeyValue',
  'ToolsMailbox',
  'ToolsMigration',
  'ToolsProcedure',
];

describe('package-helpers — wireToolsBackend', () => {
  let root: string;
  let originalCwd: string;
  let backendDir: string;

  const src = (...segments: string[]) => join(backendDir, 'src', ...segments);
  const read = (...segments: string[]) => fs.readFileSync(src(...segments), 'utf8');

  function write(content: string, ...segments: string[]): void {
    fs.mkdirSync(join(src(...segments), '..'), { recursive: true });
    fs.writeFileSync(src(...segments), content, 'utf8');
  }

  /** A fresh context per run, like the real installer: ts-morph caches nothing across runs. */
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
      async exec() {},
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
    root = fs.mkdtempSync(join(tmpdir(), 'aurora-wire-tools-'));
    backendDir = join(root, 'backend');
    write(BRIDGES_MODULE, '@bridges', 'bridges.module.ts');
    write(IDENTITY_PROVIDERS_BARREL, '@bridges', 'providers', 'index.ts');
    write(EMPTY_DRIZZLE_SCHEMA, '@config', 'drizzle', 'aurora-drizzle-schema.ts');
    write(EMPTY_FIELD_SCHEMAS, '@config', 'drizzle', 'aurora-field-schemas.ts');
    fs.writeFileSync(join(backendDir, 'tsconfig.json'), '{}', 'utf8');
    process.chdir(root);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(root, { force: true, recursive: true });
  });

  describe('bridges.module.ts', () => {
    it('imports ToolsModule and lists it, and only it, in @Module.imports', async () => {
      await wireToolsBackend(buildContext());

      expect(arrayTexts('imports')).to.deep.equal(['ToolsModule']);
      expect(read('@bridges', 'bridges.module.ts')).to.include(
        "from '@api/tools/tools.module.js'",
      );
    });

    it('lists exactly the eight tools bridges in @Module.providers', async () => {
      await wireToolsBackend(buildContext());

      expect(arrayTexts('providers')).to.have.members(TOOLS_BRIDGE_CONSTS);
    });

    it('lists exactly the eight TOOLS_* tokens in @Module.exports', async () => {
      await wireToolsBackend(buildContext());

      expect(arrayTexts('exports')).to.have.members(TOOLS_TOKENS);
    });

    it('imports each token from its module barrel, never from a ports sub-folder (HR-BARRELS-002)', async () => {
      await wireToolsBackend(buildContext());

      const text = read('@bridges', 'bridges.module.ts');
      expect(text).to.match(
        /import \{[^}]*TOOLS_KEY_VALUE_CONFIG[^}]*\} from '@bridges\/tools\/key-value\/index\.js'/,
      );
      expect(text).to.match(
        /import \{[^}]*TOOLS_KEY_VALUE_SEEDER[^}]*\} from '@bridges\/tools\/key-value\/index\.js'/,
      );
      expect(text).to.match(
        /import \{[^}]*TOOLS_CUSTOM_FIELD_DEFINITION_READER[^}]*\} from '@bridges\/tools\/custom-field\/index\.js'/,
      );
      expect(text).to.match(
        /import \{[^}]*TOOLS_CUSTOM_FIELD_SEEDER[^}]*\} from '@bridges\/tools\/custom-field\/index\.js'/,
      );
      expect(text).to.match(
        /import \{[^}]*TOOLS_CUSTOM_FIELD_VALUE_STORE[^}]*\} from '@bridges\/tools\/custom-field\/index\.js'/,
      );
      expect(text).to.match(
        /import \{[^}]*TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR[^}]*\} from '@bridges\/tools\/custom-field-entity\/index\.js'/,
      );
      expect(text).to.match(
        /import \{[^}]*TOOLS_MAILBOX_INBOUND[^}]*\} from '@bridges\/tools\/mailbox\/index\.js'/,
      );
      expect(text).to.match(
        /import \{[^}]*TOOLS_MAILBOX_SENDER[^}]*\} from '@bridges\/tools\/mailbox\/index\.js'/,
      );
      expect(text).to.not.include('/ports/');
    });

    it('imports the eight bridge consts from the providers barrel', async () => {
      await wireToolsBackend(buildContext());

      const text = read('@bridges', 'bridges.module.ts');
      for (const bridge of TOOLS_BRIDGE_CONSTS) {
        expect(text).to.match(
          new RegExp(`import \\{[^}]*${bridge}[^}]*\\} from '@bridges/providers/index\\.js'`),
        );
      }
    });

    it('names neither iam nor o-auth in any wired line', async () => {
      await wireToolsBackend(buildContext());

      expect(read('@bridges', 'bridges.module.ts')).to.not.match(/iam|o-auth|OAuth/i);
    });
  });

  describe('providers barrel', () => {
    it('adds the eight tools lines and keeps the identity lines', async () => {
      await wireToolsBackend(buildContext());

      const lines = read('@bridges', 'providers', 'index.ts')
        .split('\n')
        .filter((l) => l.startsWith('export'));
      expect(lines).to.have.members([
        "export * from './account-loader.bridge.js';",
        "export * from './credential-verifier.bridge.js';",
        "export * from './iam-client-reader.bridge.js';",
        "export * from './tools-custom-field-definition-reader.bridge.js';",
        "export * from './tools-custom-field-entity-registrar.bridge.js';",
        "export * from './tools-custom-field-seeder.bridge.js';",
        "export * from './tools-custom-field-value-store.bridge.js';",
        "export * from './tools-key-value-config.bridge.js';",
        "export * from './tools-key-value-seeder.bridge.js';",
        "export * from './tools-mailbox-inbound.bridge.js';",
        "export * from './tools-mailbox-sender.bridge.js';",
      ]);
    });
  });

  describe('Drizzle aggregators', () => {
    it('spreads toolsSchema and toolsRelations into the schema aggregation', async () => {
      await wireToolsBackend(buildContext());

      const text = read('@config', 'drizzle', 'aurora-drizzle-schema.ts');
      expect(text).to.include('...toolsSchema');
      expect(text).to.include('...toolsRelations');
      expect(text).to.include("from '@app/tools/tools.relations.js'");
    });

    it('registers the eleven Tools aggregates in the field-schema registry', async () => {
      await wireToolsBackend(buildContext());

      const text = read('@config', 'drizzle', 'aurora-field-schemas.ts');
      for (const aggregate of TOOLS_AGGREGATES) {
        expect(text, aggregate).to.match(
          new RegExp(`${aggregate}: ${aggregate}FieldSchema`),
        );
      }

      expect(text).to.include(
        "import { ToolsKeyValueFieldSchema } from '@app/tools/key-value/domain/index.js'",
      );
      expect(text).to.include(
        "from '@app/tools/custom-field-definition/domain/index.js'",
      );
    });

    it('is a no-op for an aggregator file the application does not have', async () => {
      fs.rmSync(src('@config', 'drizzle', 'aurora-field-schemas.ts'));

      await wireToolsBackend(buildContext());

      expect(fs.existsSync(src('@config', 'drizzle', 'aurora-field-schemas.ts'))).to.be.false;
      expect(read('@config', 'drizzle', 'aurora-drizzle-schema.ts')).to.include('...toolsSchema');
    });
  });

  describe('idempotency', () => {
    it('leaves every touched file byte-identical on a second run', async () => {
      const touched: string[][] = [
        ['@bridges', 'bridges.module.ts'],
        ['@bridges', 'providers', 'index.ts'],
        ['@config', 'drizzle', 'aurora-drizzle-schema.ts'],
        ['@config', 'drizzle', 'aurora-field-schemas.ts'],
      ];

      await wireToolsBackend(buildContext());
      const first = touched.map((segments) => read(...segments));
      await wireToolsBackend(buildContext());
      const second = touched.map((segments) => read(...segments));

      expect(second).to.deep.equal(first);
    });

    it('does not duplicate the module, bridges or tokens after two runs', async () => {
      await wireToolsBackend(buildContext());
      await wireToolsBackend(buildContext());

      expect(arrayTexts('imports')).to.have.length(1);
      expect(arrayTexts('providers')).to.have.length(TOOLS_BRIDGE_CONSTS.length);
      expect(arrayTexts('exports')).to.have.length(TOOLS_TOKENS.length);
    });
  });
});
