/**
 * Backend `production-planning` installer, end to end against a temp backend workspace on top of
 * the wiring `identity` leaves behind. The helpers have their own suites; what is pinned here is
 * what only this installer decides: which composition-root files it touches, with what, and what
 * it tells the app owner.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { IndentationText, Project, QuoteKind } from 'ts-morph';
import { NewLineKind } from 'typescript';

import type { PackageInstallerContext } from '../../../src/generator/packages/package-installer.js';

import { CodeWriter } from '../../../src/generator/engine/code-writer/code-writer.js';
import installProductionPlanning from '../../../src/generator/packages/installers/production-planning.js';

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

describe('backend installer — production-planning', () => {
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

  function buildContext(options: { preloadFromTsConfig?: boolean } = {}): PackageInstallerContext {
    const project = new Project({
      compilerOptions: { allowJs: true, skipLibCheck: true },
      manipulationSettings: {
        indentationText: IndentationText.TwoSpaces,
        newLineKind: NewLineKind.LineFeed,
        quoteKind: QuoteKind.Single,
        usePrefixAndSuffixTextForRename: false,
        useTrailingCommas: false,
      },
      ...(options.preloadFromTsConfig
        ? { tsConfigFilePath: join(backendDir, 'tsconfig.json') }
        : { skipAddingFilesFromTsConfig: true }),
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
    root = fs.mkdtempSync(join(tmpdir(), 'aurora-back-pp-'));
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

  it('declares ProductionPlanningModule in app.module.ts', async () => {
    await installProductionPlanning(buildContext());

    const text = read('app.module.ts');
    expect(text).to.include(
      "import { ProductionPlanningModule } from '@api/production-planning/production-planning.module.js'",
    );
    expect(text).to.match(/imports: \[\s*ProductionPlanningModule\s*\]/);
  });

  it('registers the operator-account adapter and bridge in BridgesModule and exports only the token', async () => {
    await installProductionPlanning(buildContext());

    expect(bridgesArray('providers')).to.deep.equal([
      'iamClientReaderBridge',
      'IamOperatorAccountReaderAdapter',
      'productionPlanningOperatorAccountReaderBridge',
    ]);
    expect(bridgesArray('exports')).to.deep.equal([
      'IAM_CLIENT_READER',
      'PRODUCTION_PLANNING_OPERATOR_ACCOUNT_READER',
    ]);
    expect(bridgesArray('imports'), 'IamModule stays as identity left it').to.deep.equal(['IamModule']);
  });

  it('adds the bridge file to the providers barrel without dropping the lines already there', async () => {
    await installProductionPlanning(buildContext());

    expect(read('@bridges', 'providers', 'index.ts').split('\n').filter(Boolean)).to.deep.equal([
      "export * from './iam-client-reader.bridge.js';",
      "export * from './production-planning-operator-account-reader.bridge.js';",
    ]);
  });

  it('registers the BC in both Drizzle aggregators', async () => {
    await installProductionPlanning(buildContext());

    const aggregation = read('@config', 'drizzle', 'aurora-drizzle-schema.ts');
    expect(aggregation).to.match(/\.\.\.productionPlanningSchema\b/);
    expect(aggregation).to.match(/\.\.\.productionPlanningRelations\b/);
    expect(aggregation).to.include("from '@app/production-planning/production-planning.relations.js'");

    const registry = read('@config', 'drizzle', 'aurora-field-schemas.ts');
    const aggregates = [...registry.matchAll(/^\s*(ProductionPlanning\w+):/gm)].map((m) => m[1]);
    expect(aggregates).to.have.members([
      'ProductionPlanningAccountProductionOrderPosition',
      'ProductionPlanningEquipment',
      'ProductionPlanningEquipmentFormat',
      'ProductionPlanningEquipmentProcess',
      'ProductionPlanningIssueType',
      'ProductionPlanningProcess',
      'ProductionPlanningProduct',
      'ProductionPlanningProductionCenter',
      'ProductionPlanningProductionOrderHeader',
      'ProductionPlanningProductionOrderPosition',
      'ProductionPlanningProductionOrderPositionEvent',
      'ProductionPlanningRoom',
    ]);
    expect(registry).to.include(
      "import { ProductionPlanningRoomFieldSchema } from '@app/production-planning/room/domain/index.js'",
    );
  });

  it('declares the three relations to iamAccount, the many-to-many one through the pivot', async () => {
    await installProductionPlanning(buildContext());

    const text = squash(read('@config', 'drizzle', 'aurora-drizzle-schema.ts'));
    expect(text).to.include(
      'account: r.one.iamAccount({ from: r.productionPlanningProductionOrderPositionEvent.accountId, to: r.iamAccount.id })',
    );
    expect(text).to.include(
      'account: r.one.iamAccount({ from: r.productionPlanningAccountProductionOrderPosition.accountId, to: r.iamAccount.id })',
    );
    expect(text).to.match(
      /accounts: r\.many\.iamAccount\(\{ from: r\.productionPlanningProductionOrderPosition\.id\.through\( ?r\.productionPlanningAccountProductionOrderPosition\.productionOrderPositionId,? ?\), to: r\.iamAccount\.id\.through\(r\.productionPlanningAccountProductionOrderPosition\.accountId\),? \}\)/,
    );
    expect(text.match(/r\.(one|many)\./g)).to.have.length(3);
  });

  it('merges the cross-BC relations into auroraDrizzleRelations so they take effect', async () => {
    await installProductionPlanning(buildContext());

    const text = squash(read('@config', 'drizzle', 'aurora-drizzle-schema.ts'));
    for (const owner of [
      'productionPlanningAccountProductionOrderPosition',
      'productionPlanningProductionOrderPosition',
      'productionPlanningProductionOrderPositionEvent',
    ]) {
      expect(text, owner).to.include(`...productionPlanningRelations.${owner}.relations`);
      expect(text, owner).to.include(`...crossBcRelations.${owner}.relations`);
    }
  });

  it('leaves every touched file byte-identical on a second run', async () => {
    await installProductionPlanning(buildContext());
    const files = [
      ['app.module.ts'],
      ['@bridges', 'bridges.module.ts'],
      ['@bridges', 'providers', 'index.ts'],
      ['@config', 'drizzle', 'aurora-drizzle-schema.ts'],
      ['@config', 'drizzle', 'aurora-field-schemas.ts'],
    ];
    const first = files.map((segments) => read(...segments));

    await installProductionPlanning(buildContext());

    expect(files.map((segments) => read(...segments))).to.deep.equal(first);
  });

  it('keeps the Drizzle spreads when the context preloads the project like production', async () => {
    await installProductionPlanning(buildContext({ preloadFromTsConfig: true }));

    const text = squash(read('@config', 'drizzle', 'aurora-drizzle-schema.ts'));
    expect(text).to.match(/\.\.\.productionPlanningSchema\b/);
    expect(text).to.include('...crossBcRelations.productionPlanningProductionOrderPosition.relations');
  });

  it('formats the touched files, then regenerates the GraphQL typings last', async () => {
    await installProductionPlanning(buildContext());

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

  it('fails naming the aggregation file when crossBcRelations cannot be anchored', async () => {
    write(
      'export const auroraDrizzleSchema = {};\n\nexport const auroraDrizzleRelations = {};\n',
      '@config',
      'drizzle',
      'aurora-drizzle-schema.ts',
    );

    let error: Error | undefined;
    try {
      await installProductionPlanning(buildContext());
    } catch (error_) {
      error = error_ as Error;
    }

    expect(error?.message).to.include('crossBcRelations');
  });

  describe('banner', () => {
    it('states that identity is required and must be installed first', async () => {
      const banner = squash(await installProductionPlanning(buildContext()));

      expect(banner).to.match(/requires the identity package/i);
      expect(banner).to.include('catalyst add identity');
    });

    it('lists the steps the app owner still has to do', async () => {
      const banner = squash(await installProductionPlanning(buildContext()));

      expect(banner).to.include('pnpm db:generate');
      expect(banner).to.include('/tools/procedure/run-scripts');
      expect(banner).to.include('/tools/migration/run-scripts');
      expect(banner).to.include('productionPlanning.operatorAccount.roleId');
      expect(banner).to.include('productionPlanning.access');
      expect(banner).to.include('APP_CORS_ORIGIN');
    });
  });
});
