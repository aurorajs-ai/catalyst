/**
 * Backend `common` installer, end to end against a temp backend workspace. The helpers have their
 * own suites; what is pinned here is what only this installer decides: which composition-root files
 * it touches, with what, and what it tells the app owner. It replaces the legacy installer that
 * swapped the language adapter: the JSON adapter stays wired.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { IndentationText, Project, QuoteKind } from 'ts-morph';
import { NewLineKind } from 'typescript';

import type { PackageInstallerContext } from '../../../src/generator/packages/package-installer.js';

import { CodeWriter } from '../../../src/generator/engine/code-writer/code-writer.js';
import installCommon from '../../../src/generator/packages/installers/common.js';

const APP_MODULE = `import { Module } from '@nestjs/common';

@Module({
  imports: [],
})
export class AppModule {}
`;

const AGGREGATION = `import { defineRelationsPart } from 'drizzle-orm';

export const auroraDrizzleSchema = {
};

const crossBcRelations = defineRelationsPart(auroraDrizzleSchema, (r) => ({
}));

export const auroraDrizzleRelations = {
};
`;

const FIELD_SCHEMAS = `import { FieldSchema } from '@aurorajs.dev/core-back';

export const auroraFieldSchemas: Record<string, FieldSchema[]> = {
};
`;

const LANG_PROVIDERS = `export const langProviderBindings = [{ provide: 'JSON_ADAPTER' }];\n`;

const SHARED_MODULE = `import { Module } from '@nestjs/common';

@Module({
  providers: [CoreGetLangsService],
})
export class SharedModule {}
`;

const squash = (text: string) => text.replaceAll(/\s+/g, ' ');

describe('backend installer — common', () => {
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

  beforeEach(() => {
    originalCwd = process.cwd();
    root = fs.mkdtempSync(join(tmpdir(), 'aurora-back-common-'));
    backendDir = join(root, 'backend');
    execCalls = [];
    write(APP_MODULE, 'app.module.ts');
    write(AGGREGATION, '@config', 'drizzle', 'aurora-drizzle-schema.ts');
    write(FIELD_SCHEMAS, '@config', 'drizzle', 'aurora-field-schemas.ts');
    write(LANG_PROVIDERS, '@config', 'lang', 'lang.providers.ts');
    write(SHARED_MODULE, '@aurora', 'shared.module.ts');
    fs.writeFileSync(join(backendDir, 'tsconfig.json'), '{}', 'utf8');
    process.chdir(root);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(root, { force: true, recursive: true });
  });

  it('declares CommonModule from the current layout in app.module.ts', async () => {
    await installCommon(buildContext());

    const text = read('app.module.ts');
    expect(text).to.include("import { CommonModule } from '@api/common/common.module.js'");
    expect(text).to.match(/imports: \[\s*CommonModule\s*\]/);
  });

  it('leaves the language adapter alone: @config/lang and SharedModule stay as they were', async () => {
    await installCommon(buildContext());

    expect(read('@config', 'lang', 'lang.providers.ts')).to.equal(LANG_PROVIDERS);
    expect(read('@aurora', 'shared.module.ts')).to.equal(SHARED_MODULE);
  });

  it('registers the BC in both Drizzle aggregators with its five aggregates', async () => {
    await installCommon(buildContext());

    const aggregation = read('@config', 'drizzle', 'aurora-drizzle-schema.ts');
    expect(aggregation).to.match(/\.\.\.commonSchema\b/);
    expect(aggregation).to.match(/\.\.\.commonRelations\b/);
    expect(aggregation).to.include("from '@app/common/common.relations.js'");

    const registry = read('@config', 'drizzle', 'aurora-field-schemas.ts');
    const aggregates = [...registry.matchAll(/^\s*(Common\w+):/gm)].map((m) => m[1]);
    expect(aggregates).to.have.members([
      'CommonAdministrativeAreaLevel1',
      'CommonAdministrativeAreaLevel2',
      'CommonAdministrativeAreaLevel3',
      'CommonCountry',
      'CommonLang',
    ]);
    expect(registry).to.include(
      "import { CommonCountryFieldSchema } from '@app/common/country/domain/index.js'",
    );
    expect(registry).to.include(
      "import { CommonAdministrativeAreaLevel1FieldSchema } from '@app/common/administrative-area-level-1/domain/index.js'",
    );
  });

  it('declares no cross-BC relation: common owns none', async () => {
    await installCommon(buildContext());

    expect(read('@config', 'drizzle', 'aurora-drizzle-schema.ts')).to.not.match(/r\.(one|many)\./);
  });

  it('leaves every touched file byte-identical on a second run', async () => {
    await installCommon(buildContext());
    const files = [
      ['app.module.ts'],
      ['@config', 'drizzle', 'aurora-drizzle-schema.ts'],
      ['@config', 'drizzle', 'aurora-field-schemas.ts'],
    ];
    const first = files.map((segments) => read(...segments));

    await installCommon(buildContext());

    expect(files.map((segments) => read(...segments))).to.deep.equal(first);
  });

  it('formats the touched files, then regenerates the GraphQL typings last', async () => {
    await installCommon(buildContext());

    expect(execCalls).to.have.length(2);
    expect(execCalls[0]).to.match(/^npx prettier --write /);
    for (const file of [
      'src/app.module.ts',
      'src/@config/drizzle/aurora-drizzle-schema.ts',
      'src/@config/drizzle/aurora-field-schemas.ts',
    ]) {
      expect(execCalls[0], file).to.include(file);
    }

    expect(execCalls[1]).to.equal('npx ts-node generate-typings');
  });

  describe('banner', () => {
    it('states that identity is required and must be installed first', async () => {
      const banner = squash(await installCommon(buildContext()));

      expect(banner).to.match(/requires the identity package/i);
      expect(banner).to.include('catalyst add identity');
    });

    it('lists the steps the app owner still has to do', async () => {
      const banner = squash(await installCommon(buildContext()));

      expect(banner).to.include('pnpm db:generate --name common');
      expect(banner).to.include('common.access');
      expect(banner).to.match(/IAM panel/);
    });
  });
});
