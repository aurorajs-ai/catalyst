/**
 * Backend `automation` installer, end to end against a temp backend workspace on top of the wiring
 * `identity` leaves behind. The helpers have their own suites; what is pinned here is what only this
 * installer decides: which composition-root files it touches, with what, and what it tells the app
 * owner.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { IndentationText, Project, QuoteKind } from 'ts-morph';
import { NewLineKind } from 'typescript';

import type { PackageInstallerContext } from '../../../src/generator/packages/package-installer.js';

import { CodeWriter } from '../../../src/generator/engine/code-writer/code-writer.js';
import installAutomation from '../../../src/generator/packages/installers/automation.js';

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

describe('backend installer — automation', () => {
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
    root = fs.mkdtempSync(join(tmpdir(), 'aurora-back-automation-'));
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

  it('declares AutomationModule in app.module.ts', async () => {
    await installAutomation(buildContext());

    const text = read('app.module.ts');
    expect(text).to.include("import { AutomationModule } from '@api/automation/automation.module.js'");
    expect(text).to.match(/imports: \[\s*AutomationModule\s*\]/);
  });

  it('imports AutomationModule in BridgesModule and wires five bridges with their five tokens, no adapter', async () => {
    await installAutomation(buildContext());

    expect(bridgesArray('imports')).to.deep.equal(['IamModule', 'AutomationModule']);
    expect(bridgesArray('providers')).to.deep.equal([
      'iamClientReaderBridge',
      'automationRulesEngineEvaluatorBridge',
      'automationRulesEngineRegistrarBridge',
      'automationStateMachineReaderBridge',
      'automationStateMachineRegistrarBridge',
      'automationStateMachineTransitionerBridge',
    ]);
    expect(bridgesArray('exports')).to.deep.equal([
      'IAM_CLIENT_READER',
      'AUTOMATION_RULES_ENGINE_EVALUATOR',
      'AUTOMATION_RULES_ENGINE_REGISTRAR',
      'AUTOMATION_STATE_MACHINE_READER',
      'AUTOMATION_STATE_MACHINE_REGISTRAR',
      'AUTOMATION_STATE_MACHINE_TRANSITIONER',
    ]);
    expect(read('@bridges', 'bridges.module.ts')).to.not.match(/Adapter\b/);
  });

  it('adds the five bridge files to the providers barrel without dropping the lines already there', async () => {
    await installAutomation(buildContext());

    expect(read('@bridges', 'providers', 'index.ts').split('\n').filter(Boolean)).to.deep.equal([
      "export * from './iam-client-reader.bridge.js';",
      "export * from './automation-rules-engine-evaluator.bridge.js';",
      "export * from './automation-rules-engine-registrar.bridge.js';",
      "export * from './automation-state-machine-reader.bridge.js';",
      "export * from './automation-state-machine-registrar.bridge.js';",
      "export * from './automation-state-machine-transitioner.bridge.js';",
    ]);
  });

  it('registers the BC in both Drizzle aggregators with every aggregate of the reference registry', async () => {
    await installAutomation(buildContext());

    const aggregation = read('@config', 'drizzle', 'aurora-drizzle-schema.ts');
    expect(aggregation).to.match(/\.\.\.automationSchema\b/);
    expect(aggregation).to.match(/\.\.\.automationRelations\b/);
    expect(aggregation).to.include("from '@app/automation/automation.relations.js'");

    const registry = read('@config', 'drizzle', 'aurora-field-schemas.ts');
    const aggregates = [...registry.matchAll(/^\s*(Automation\w+):/gm)].map((m) => m[1]);
    expect(aggregates).to.have.members([
      'AutomationRulesEngineAction',
      'AutomationRulesEngineActionType',
      'AutomationRulesEngineCondition',
      'AutomationRulesEngineDefinition',
      'AutomationRulesEngineDefinitionCell',
      'AutomationRulesEngineDefinitionColumn',
      'AutomationRulesEngineDefinitionRow',
      'AutomationRulesEngineEntity',
      'AutomationRulesEngineField',
      'AutomationRulesEngineOperator',
      'AutomationRulesEngineRule',
      'AutomationStateMachineCategory',
      'AutomationStateMachineHistory',
      'AutomationStateMachineMachine',
      'AutomationStateMachineState',
      'AutomationStateMachineTransition',
      'AutomationStateMachineTransitionRole',
    ]);
    expect(registry).to.include(
      "import { AutomationRulesEngineDefinitionCellFieldSchema } from '@app/automation/rules-engine-definition-cell/domain/index.js'",
    );
  });

  it('declares the three relations to iam, the many-to-many one through the pivot', async () => {
    await installAutomation(buildContext());

    const text = squash(read('@config', 'drizzle', 'aurora-drizzle-schema.ts'));
    expect(text).to.include(
      'account: r.one.iamAccount({ from: r.automationStateMachineHistory.accountId, to: r.iamAccount.id })',
    );
    expect(text).to.match(
      /roles: r\.many\.iamRole\(\{ from: r\.automationStateMachineTransition\.id\.through\( ?r\.automationStateMachineTransitionRole\.stateMachineTransitionId,? ?\), to: r\.iamRole\.id\.through\(r\.automationStateMachineTransitionRole\.roleId\),? \}\)/,
    );
    expect(text).to.include(
      'role: r.one.iamRole({ from: r.automationStateMachineTransitionRole.roleId, to: r.iamRole.id })',
    );
    expect(text.match(/r\.(one|many)\./g)).to.have.length(3);
  });

  it('merges the cross-BC relations into auroraDrizzleRelations so they take effect', async () => {
    await installAutomation(buildContext());

    const text = squash(read('@config', 'drizzle', 'aurora-drizzle-schema.ts'));
    for (const owner of [
      'automationStateMachineHistory',
      'automationStateMachineTransition',
      'automationStateMachineTransitionRole',
    ]) {
      expect(text, owner).to.include(`...automationRelations.${owner}.relations`);
      expect(text, owner).to.include(`...crossBcRelations.${owner}.relations`);
    }
  });

  it('leaves every touched file byte-identical on a second run', async () => {
    await installAutomation(buildContext());
    const files = [
      ['app.module.ts'],
      ['@bridges', 'bridges.module.ts'],
      ['@bridges', 'providers', 'index.ts'],
      ['@config', 'drizzle', 'aurora-drizzle-schema.ts'],
      ['@config', 'drizzle', 'aurora-field-schemas.ts'],
    ];
    const first = files.map((segments) => read(...segments));

    await installAutomation(buildContext());

    expect(files.map((segments) => read(...segments))).to.deep.equal(first);
  });

  it('formats the touched files, then regenerates the GraphQL typings last', async () => {
    await installAutomation(buildContext());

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
    it('states that identity is required and must be installed first', async () => {
      const banner = squash(await installAutomation(buildContext()));

      expect(banner).to.match(/requires the identity package/i);
      expect(banner).to.include('catalyst add identity');
    });

    it('lists the steps the app owner still has to do', async () => {
      const banner = squash(await installAutomation(buildContext()));

      expect(banner).to.include('pnpm db:generate --name automation');
      expect(banner).to.include('automation.access');
      expect(banner).to.match(/IAM panel/);
    });
  });
});
