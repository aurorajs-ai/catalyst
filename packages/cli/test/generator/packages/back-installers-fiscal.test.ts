/**
 * Backend `fiscal` installer, end to end against a temp backend workspace on top of the wiring
 * `identity` leaves behind. The helpers have their own suites; what is pinned here is what only this
 * installer decides: which composition-root files it touches, with what, and what it tells the app
 * owner. The geography adapter lives in the consumer's `@bridges/` (HR-BRIDGES-003, E3), so it is a
 * provider of `BridgesModule` while `CommonModule` is only imported.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { IndentationText, Project, QuoteKind } from 'ts-morph';
import { NewLineKind } from 'typescript';

import type { PackageInstallerContext } from '../../../src/generator/packages/package-installer.js';

import { CodeWriter } from '../../../src/generator/engine/code-writer/code-writer.js';
import installFiscal from '../../../src/generator/packages/installers/fiscal.js';

const APP_MODULE = `import { Module } from '@nestjs/common';

@Module({
  imports: [],
})
export class AppModule {}
`;

/** `bridges.module.ts` as `identity` leaves it: `IamModule` imported, a token already exported. */
const BRIDGES_MODULE = `import { IamModule } from '@api/iam/iam.module.js';
import { Global, Module } from '@nestjs/common';

@Global()
@Module({
  imports: [IamModule],
  providers: [
    iamClientReaderBridge,
],
  exports: [
    IAM_CLIENT_READER,
],
})
export class BridgesModule {}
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

const squash = (text: string) => text.replaceAll(/\s+/g, ' ');

describe('backend installer — fiscal', () => {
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

  function bridgesArray(propertyName: string): string[] {
    const sf = new Project({ skipAddingFilesFromTsConfig: true }).addSourceFileAtPath(
      src('@bridges', 'bridges.module.ts'),
    );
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
    root = fs.mkdtempSync(join(tmpdir(), 'aurora-back-fiscal-'));
    backendDir = join(root, 'backend');
    execCalls = [];
    write(APP_MODULE, 'app.module.ts');
    write(BRIDGES_MODULE, '@bridges', 'bridges.module.ts');
    write("export * from './iam-client-reader.bridge.js';\n", '@bridges', 'providers', 'index.ts');
    write(AGGREGATION, '@config', 'drizzle', 'aurora-drizzle-schema.ts');
    write(FIELD_SCHEMAS, '@config', 'drizzle', 'aurora-field-schemas.ts');
    fs.writeFileSync(join(backendDir, 'tsconfig.json'), '{}', 'utf8');
    process.chdir(root);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(root, { force: true, recursive: true });
  });

  it('declares FiscalModule in app.module.ts', async () => {
    await installFiscal(buildContext());

    const text = read('app.module.ts');
    expect(text).to.include("import { FiscalModule } from '@api/fiscal/fiscal.module.js'");
    expect(text).to.match(/imports: \[\s*FiscalModule\s*\]/);
  });

  it('registers the geography adapter and bridge in BridgesModule, imports CommonModule and exports only the token', async () => {
    await installFiscal(buildContext());

    expect(bridgesArray('imports')).to.deep.equal(['IamModule', 'CommonModule']);
    expect(bridgesArray('providers')).to.deep.equal([
      'iamClientReaderBridge',
      'CommonGeographyReaderAdapter',
      'fiscalGeographyReaderBridge',
    ]);
    expect(bridgesArray('exports')).to.deep.equal(['IAM_CLIENT_READER', 'FISCAL_GEOGRAPHY_READER']);
    const text = read('@bridges', 'bridges.module.ts');
    expect(text).to.include("import { CommonModule } from '@api/common/common.module.js'");
    expect(text).to.include(
      "import { CommonGeographyReaderAdapter } from '@bridges/fiscal/geography/adapters/index.js'",
    );
    expect(text).to.include("import { FISCAL_GEOGRAPHY_READER } from '@bridges/fiscal/geography/index.js'");
  });

  it('adds the bridge file to the providers barrel without dropping the lines already there', async () => {
    await installFiscal(buildContext());

    expect(read('@bridges', 'providers', 'index.ts').split('\n').filter(Boolean)).to.deep.equal([
      "export * from './iam-client-reader.bridge.js';",
      "export * from './fiscal-geography-reader.bridge.js';",
    ]);
  });

  it('registers the BC in both Drizzle aggregators with its four aggregates', async () => {
    await installFiscal(buildContext());

    const aggregation = read('@config', 'drizzle', 'aurora-drizzle-schema.ts');
    expect(aggregation).to.match(/\.\.\.fiscalSchema\b/);
    expect(aggregation).to.match(/\.\.\.fiscalRelations\b/);
    expect(aggregation).to.include("from '@app/fiscal/fiscal.relations.js'");

    const registry = read('@config', 'drizzle', 'aurora-field-schemas.ts');
    const aggregates = [...registry.matchAll(/^\s*(Fiscal\w+):/gm)].map((m) => m[1]);
    expect(aggregates).to.have.members(['FiscalPosition', 'FiscalTax', 'FiscalTaxGroup', 'FiscalTaxPosition']);
    expect(registry).to.include(
      "import { FiscalTaxGroupFieldSchema } from '@app/fiscal/tax-group/domain/index.js'",
    );
  });

  it('declares the two fiscalTax relations to common', async () => {
    await installFiscal(buildContext());

    const text = squash(read('@config', 'drizzle', 'aurora-drizzle-schema.ts'));
    expect(text).to.include(
      'administrativeAreaLevel1: r.one.commonAdministrativeAreaLevel1({ from: r.fiscalTax.administrativeAreaLevel1Id, to: r.commonAdministrativeAreaLevel1.id })',
    );
    expect(text).to.include('country: r.one.commonCountry({ from: r.fiscalTax.countryId, to: r.commonCountry.id })');
    expect(text.match(/r\.(one|many)\./g)).to.have.length(2);
    expect(text).to.include('...fiscalRelations.fiscalTax.relations');
    expect(text).to.include('...crossBcRelations.fiscalTax.relations');
  });

  it('leaves every touched file byte-identical on a second run', async () => {
    await installFiscal(buildContext());
    const files = [
      ['app.module.ts'],
      ['@bridges', 'bridges.module.ts'],
      ['@bridges', 'providers', 'index.ts'],
      ['@config', 'drizzle', 'aurora-drizzle-schema.ts'],
      ['@config', 'drizzle', 'aurora-field-schemas.ts'],
    ];
    const first = files.map((segments) => read(...segments));

    await installFiscal(buildContext());

    expect(files.map((segments) => read(...segments))).to.deep.equal(first);
  });

  it('formats the touched files, then regenerates the GraphQL typings last', async () => {
    await installFiscal(buildContext());

    expect(execCalls).to.have.length(2);
    expect(execCalls[0]).to.match(/^npx prettier --write /);
    for (const file of [
      'src/app.module.ts',
      'src/@bridges/bridges.module.ts',
      'src/@bridges/providers/index.ts',
      'src/@config/drizzle/aurora-drizzle-schema.ts',
      'src/@config/drizzle/aurora-field-schemas.ts',
    ]) {
      expect(execCalls[0], file).to.include(file);
    }

    expect(execCalls[1]).to.equal('npx ts-node generate-typings');
  });

  describe('banner', () => {
    it('names identity then common as the packages to install first', async () => {
      const banner = squash(await installFiscal(buildContext()));

      expect(banner).to.include('catalyst add identity');
      expect(banner).to.include('catalyst add common');
      expect(banner.indexOf('catalyst add identity')).to.be.lessThan(banner.indexOf('catalyst add common'));
    });

    it('lists the steps the app owner still has to do', async () => {
      const banner = squash(await installFiscal(buildContext()));

      expect(banner).to.include('pnpm db:generate --name fiscal');
      expect(banner).to.include('fiscal.access');
      expect(banner).to.match(/IAM panel/);
    });
  });
});
