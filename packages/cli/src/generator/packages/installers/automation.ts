import type { PackageInstallerContext } from '../package-installer.js';

import {
  type BridgeEntry,
  declareBackPackageModule,
  ensureBridgesProvidersExports,
  formatWorkspaceFiles,
  renderBanner,
  runGraphqlTypes,
  wireBridgeEntry,
} from '../package-helpers.js';

/** `AutomationModule` registers and exports the adapters of its five ports, so no entry carries one. */
const SUPPLIER_MODULE = {
  importPath: '@api/automation/automation.module.js',
  name: 'AutomationModule',
};

const RULES_ENGINE_INDEX = '@bridges/automation/rules-engine/index.js';
const STATE_MACHINE_INDEX = '@bridges/automation/state-machine/index.js';

const BRIDGES: readonly BridgeEntry[] = [
  {
    bridge: 'automationRulesEngineEvaluatorBridge',
    supplierModule: SUPPLIER_MODULE,
    token: { importPath: RULES_ENGINE_INDEX, name: 'AUTOMATION_RULES_ENGINE_EVALUATOR' },
  },
  {
    bridge: 'automationRulesEngineRegistrarBridge',
    supplierModule: SUPPLIER_MODULE,
    token: { importPath: RULES_ENGINE_INDEX, name: 'AUTOMATION_RULES_ENGINE_REGISTRAR' },
  },
  {
    bridge: 'automationStateMachineReaderBridge',
    supplierModule: SUPPLIER_MODULE,
    token: { importPath: STATE_MACHINE_INDEX, name: 'AUTOMATION_STATE_MACHINE_READER' },
  },
  {
    bridge: 'automationStateMachineRegistrarBridge',
    supplierModule: SUPPLIER_MODULE,
    token: { importPath: STATE_MACHINE_INDEX, name: 'AUTOMATION_STATE_MACHINE_REGISTRAR' },
  },
  {
    bridge: 'automationStateMachineTransitionerBridge',
    supplierModule: SUPPLIER_MODULE,
    token: { importPath: STATE_MACHINE_INDEX, name: 'AUTOMATION_STATE_MACHINE_TRANSITIONER' },
  },
];

const BRIDGE_FILES = [
  'automation-rules-engine-evaluator.bridge',
  'automation-rules-engine-registrar.bridge',
  'automation-state-machine-reader.bridge',
  'automation-state-machine-registrar.bridge',
  'automation-state-machine-transitioner.bridge',
];

/**
 * The aggregates of the `automation` bounded context, as `registerModuleInFieldSchemaRegistry` takes
 * them. Declared here because the package ships no `*.aurora.yaml` the CLI could read them from.
 */
const AGGREGATES = [
  ['AutomationRulesEngineAction', 'rules-engine-action'],
  ['AutomationRulesEngineActionType', 'rules-engine-action-type'],
  ['AutomationRulesEngineCondition', 'rules-engine-condition'],
  ['AutomationRulesEngineDefinition', 'rules-engine-definition'],
  ['AutomationRulesEngineDefinitionCell', 'rules-engine-definition-cell'],
  ['AutomationRulesEngineDefinitionColumn', 'rules-engine-definition-column'],
  ['AutomationRulesEngineDefinitionRow', 'rules-engine-definition-row'],
  ['AutomationRulesEngineEntity', 'rules-engine-entity'],
  ['AutomationRulesEngineField', 'rules-engine-field'],
  ['AutomationRulesEngineOperator', 'rules-engine-operator'],
  ['AutomationRulesEngineRule', 'rules-engine-rule'],
  ['AutomationStateMachineCategory', 'state-machine-category'],
  ['AutomationStateMachineHistory', 'state-machine-history'],
  ['AutomationStateMachineMachine', 'state-machine-machine'],
  ['AutomationStateMachineState', 'state-machine-state'],
  ['AutomationStateMachineTransition', 'state-machine-transition'],
  ['AutomationStateMachineTransitionRole', 'state-machine-transition-role'],
] as const;

/**
 * The relations from `automation` tables to `iam_account` and `iam_role`. Each per-BC
 * `defineRelations` sees only its own tables, so they live in `crossBcRelations`; without them
 * Drizzle crashes eager-loading `account` / `roles` / `role` on an undeclared relation.
 */
const CROSS_BC_RELATIONS = [
  {
    ownerBoundedContextCamelCase: 'automation',
    ownerKey: 'automationStateMachineHistory',
    relation: {
      expression: 'r.one.iamAccount({ from: r.automationStateMachineHistory.accountId, to: r.iamAccount.id })',
      label: 'account',
    },
  },
  {
    ownerBoundedContextCamelCase: 'automation',
    ownerKey: 'automationStateMachineTransition',
    relation: {
      expression:
        'r.many.iamRole({ from: r.automationStateMachineTransition.id.through(r.automationStateMachineTransitionRole.stateMachineTransitionId), to: r.iamRole.id.through(r.automationStateMachineTransitionRole.roleId) })',
      label: 'roles',
    },
  },
  {
    ownerBoundedContextCamelCase: 'automation',
    ownerKey: 'automationStateMachineTransitionRole',
    relation: {
      expression: 'r.one.iamRole({ from: r.automationStateMachineTransitionRole.roleId, to: r.iamRole.id })',
      label: 'role',
    },
  },
] as const;

/**
 * Automation BACKEND package installer.
 *
 * Runs after the `automation` template tree has been copied by `addBackPackage`. The package
 * requires `identity` (its history, transition and transition-role reference IAM accounts and
 * roles); this installer does not check for it, the banner says so. Responsible for:
 *
 * 1. Declaring `AutomationModule` in `app.module.ts`.
 * 2. Importing the module in `BridgesModule`, registering the five bridges and exporting the five
 *    port tokens (the module provides the adapters), then the bridge files in the
 *    `@bridges/providers/index.ts` barrel.
 * 3. Registering the BC in both Drizzle aggregators and declaring its three relations to `iam`.
 * 4. Formatting the touched files with the consumer's Prettier.
 * 5. Regenerating the GraphQL typings last.
 *
 * MUST NOT auto-run `pnpm db:generate`.
 *
 * Returns the "Next steps" banner as a string so the `add` command can print it AFTER
 * `spinner.succeed()`.
 */
export default async function install(ctx: PackageInstallerContext): Promise<string> {
  declareBackPackageModule(ctx, 'AutomationModule', '@api/automation/automation.module.js');

  const bridgesModule = ctx.sourceFile('@bridges', 'bridges.module.ts');
  for (const entry of BRIDGES) wireBridgeEntry(bridgesModule, entry);
  ensureBridgesProvidersExports(ctx.cwd, BRIDGE_FILES);

  const codeWriter = ctx.codeWriterFor('automation');
  await codeWriter.registerBcInDrizzleAggregation('automation');
  for (const [aggregateName, moduleName] of AGGREGATES) {
    // eslint-disable-next-line no-await-in-loop
    await codeWriter.registerModuleInFieldSchemaRegistry({
      aggregateName,
      boundedContextName: 'automation',
      hasCustomFields: false,
      moduleName,
    });
  }

  // A fresh writer re-reads the file the calls above just saved; `ctx.sourceFile` would hand back
  // the snapshot preloaded at context creation and overwrite those spreads.
  await ctx.codeWriterFor('automation').upsertCrossBcRelationEntries([...CROSS_BC_RELATIONS]);

  await formatWorkspaceFiles(ctx, [
    'src/app.module.ts',
    'src/@bridges/bridges.module.ts',
    'src/@bridges/providers/index.ts',
    'src/@config/drizzle/aurora-drizzle-schema.ts',
    'src/@config/drizzle/aurora-field-schemas.ts',
  ]);

  // GraphQL typings regen runs LAST: the @api/automation schemas must be on disk before the
  // generator resolves their types from @api/graphql.
  await runGraphqlTypes(ctx);

  const lines = [
    'Automation installed. It requires the identity package (IAM + OAuth + Tools): its state',
    'machine history and transitions reference IAM accounts and roles. Install it BEFORE this one',
    'with `catalyst add identity`; without it the project does not compile.',
    '',
    'Next steps:',
    '',
    '1. Generate the Drizzle migration with the tables of this package (backend workspace):',
    '     pnpm db:generate --name automation',
    '',
    '2. Restart the backend (or run pnpm dev). At boot it registers the bounded context and its',
    '   permissions in IAM and seeds the rules engine catalogs.',
    '',
    '3. Grant automation.access and the permissions of its modules to the roles that use them, in',
    '   the IAM panel: the package does not assign permissions to roles.',
  ];
  return renderBanner(lines);
}
