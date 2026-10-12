import type { PackageInstallerContext } from '../package-installer.js';

import {
  type BridgeEntry,
  declareBackPackageModule,
  ensureBridgesProvidersExports,
  formatWorkspaceFiles,
  runGraphqlTypes,
  wireBridgeEntry,
} from '../package-helpers.js';

/** The adapter lives with this package, not with `iam` (HR-BRIDGES-003, E3): `identity` installs without it. */
const OPERATOR_ACCOUNT_READER_BRIDGE: BridgeEntry = {
  adapter: {
    importPath: '@bridges/production-planning/operator-account/adapters/index.js',
    name: 'IamOperatorAccountReaderAdapter',
  },
  bridge: 'productionPlanningOperatorAccountReaderBridge',
  token: {
    importPath: '@bridges/production-planning/operator-account/ports/index.js',
    name: 'PRODUCTION_PLANNING_OPERATOR_ACCOUNT_READER',
  },
};

/**
 * The aggregates of the `production-planning` bounded context, as
 * `registerModuleInFieldSchemaRegistry` takes them. Declared here because the package ships no
 * `*.aurora.yaml` the CLI could read them from.
 */
const AGGREGATES = [
  ['ProductionPlanningAccountProductionOrderPosition', 'account-production-order-position'],
  ['ProductionPlanningEquipment', 'equipment'],
  ['ProductionPlanningEquipmentFormat', 'equipment-format'],
  ['ProductionPlanningEquipmentProcess', 'equipment-process'],
  ['ProductionPlanningIssueType', 'issue-type'],
  ['ProductionPlanningProcess', 'process'],
  ['ProductionPlanningProduct', 'product'],
  ['ProductionPlanningProductionCenter', 'production-center'],
  ['ProductionPlanningProductionOrderHeader', 'production-order-header'],
  ['ProductionPlanningProductionOrderPosition', 'production-order-position'],
  ['ProductionPlanningProductionOrderPositionEvent', 'production-order-position-event'],
  ['ProductionPlanningRoom', 'room'],
] as const;

/**
 * The relations from `production-planning` tables to `iam_account`. Each per-BC `defineRelations`
 * sees only its own tables, so they live in `crossBcRelations`; without them Drizzle crashes
 * eager-loading `account` / `accounts` on an undeclared relation.
 */
const CROSS_BC_RELATIONS = [
  {
    ownerBoundedContextCamelCase: 'productionPlanning',
    ownerKey: 'productionPlanningProductionOrderPositionEvent',
    relation: {
      expression:
        'r.one.iamAccount({ from: r.productionPlanningProductionOrderPositionEvent.accountId, to: r.iamAccount.id })',
      label: 'account',
    },
  },
  {
    ownerBoundedContextCamelCase: 'productionPlanning',
    ownerKey: 'productionPlanningAccountProductionOrderPosition',
    relation: {
      expression:
        'r.one.iamAccount({ from: r.productionPlanningAccountProductionOrderPosition.accountId, to: r.iamAccount.id })',
      label: 'account',
    },
  },
  {
    ownerBoundedContextCamelCase: 'productionPlanning',
    ownerKey: 'productionPlanningProductionOrderPosition',
    relation: {
      expression:
        'r.many.iamAccount({ from: r.productionPlanningProductionOrderPosition.id.through(r.productionPlanningAccountProductionOrderPosition.productionOrderPositionId), to: r.iamAccount.id.through(r.productionPlanningAccountProductionOrderPosition.accountId) })',
      label: 'accounts',
    },
  },
] as const;

/**
 * Production Planning BACKEND package installer.
 *
 * Runs after the `production-planning` template tree has been copied by `addBackPackage`. The
 * package requires `identity` (IAM accounts, the tools key-value store); this installer does not
 * check for it, the banner says so. Responsible for:
 *
 * 1. Declaring `ProductionPlanningModule` in `app.module.ts`.
 * 2. Registering the operator-account adapter and its bridge in `BridgesModule` and exporting the
 *    port token, then the bridge file in the `@bridges/providers/index.ts` barrel.
 * 3. Registering the BC in both Drizzle aggregators and declaring its three relations to
 *    `iam_account`.
 * 4. Formatting the touched files with the consumer's Prettier.
 * 5. Regenerating the GraphQL typings last.
 *
 * MUST NOT auto-run `pnpm db:generate` or activate the procedures and the migration it ships.
 *
 * Returns the "Next steps" banner as a string so the `add` command can print it AFTER
 * `spinner.succeed()`.
 */
export default async function install(ctx: PackageInstallerContext): Promise<string> {
  declareBackPackageModule(
    ctx,
    'ProductionPlanningModule',
    '@api/production-planning/production-planning.module.js',
  );

  wireBridgeEntry(ctx.sourceFile('@bridges', 'bridges.module.ts'), OPERATOR_ACCOUNT_READER_BRIDGE);
  ensureBridgesProvidersExports(ctx.cwd, ['production-planning-operator-account-reader.bridge']);

  const codeWriter = ctx.codeWriterFor('production-planning');
  await codeWriter.registerBcInDrizzleAggregation('production-planning');
  for (const [aggregateName, moduleName] of AGGREGATES) {
    // eslint-disable-next-line no-await-in-loop
    await codeWriter.registerModuleInFieldSchemaRegistry({
      aggregateName,
      boundedContextName: 'production-planning',
      hasCustomFields: false,
      moduleName,
    });
  }

  // A fresh writer re-reads the file the calls above just saved; `ctx.sourceFile` would hand back
  // the snapshot preloaded at context creation and overwrite those spreads.
  await ctx.codeWriterFor('production-planning').upsertCrossBcRelationEntries([...CROSS_BC_RELATIONS]);

  await formatWorkspaceFiles(ctx, [
    'src/app.module.ts',
    'src/@bridges/bridges.module.ts',
    'src/@bridges/providers/index.ts',
    'src/@config/drizzle/aurora-drizzle-schema.ts',
    'src/@config/drizzle/aurora-field-schemas.ts',
  ]);

  // GraphQL typings regen runs LAST: the @api/production-planning schemas must be on disk before
  // the generator resolves their types from @api/graphql.
  await runGraphqlTypes(ctx);

  const lines = [
    'Production Planning installed. It requires the identity package (IAM + OAuth + Tools):',
    'it reads IAM accounts and the tools key-value store. Install it BEFORE this one with',
    '`catalyst add identity`; without it the project does not compile.',
    '',
    'Next steps:',
    '',
    '1. Generate the Drizzle migration with the tables of this package (backend workspace):',
    '     pnpm db:generate --name production-planning',
    '',
    '2. Restart the backend (or run pnpm dev). At boot it registers the bounded context and its',
    '   permissions in IAM, seeds the processes and the key-values, and registers the SQL files',
    '   below as inactive records.',
    '',
    '3. Install the SQL objects through the tools run-scripts API (or the tools screens), once the',
    '   tables of step 1 exist. Activate each record (isActive = true) and then run:',
    '     POST /tools/migration/run-scripts   (create_production_order_header_code_sequence)',
    '     POST /tools/procedure/run-scripts   (the four production_planning_* triggers and functions)',
    '   Without them production order headers and positions get no code.',
    '',
    '4. Set the key-value productionPlanning.operatorAccount.roleId to the id of the IAM role',
    '   whose accounts can work as operators.',
    '',
    '5. Grant productionPlanning.access and the permissions of its modules to the roles that use',
    '   them: the package does not assign permissions to roles.',
    '',
    '6. Set APP_CORS_ORIGIN in backend/.env to the frontend origin(s), comma-separated: the',
    '   operator panel connects to the /production-dashboard websocket namespace, which rejects',
    '   every cross-origin connection without it.',
  ];
  const width = Math.max(...lines.map((line) => line.length));
  const row = (line: string) => `║  ${line.padEnd(width)}  ║`;

  return `
╔${'═'.repeat(width + 4)}╗
${lines.map((line) => row(line)).join('\n')}
╚${'═'.repeat(width + 4)}╝
`;
}
