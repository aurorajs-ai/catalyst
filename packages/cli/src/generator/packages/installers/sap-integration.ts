import { join } from 'node:path';

import type { PackageInstallerContext } from '../package-installer.js';

import {
  declareBackPackageModule,
  ensureBarrelExports,
  formatWorkspaceFiles,
  type QueueRegistration,
  registerQueuesInQueueRegistry,
  renderBanner,
  runGraphqlTypes,
} from '../package-helpers.js';

/**
 * The aggregates of the `sap-integration` bounded context, as `registerModuleInFieldSchemaRegistry`
 * takes them. Declared here because the package ships no `*.aurora.yaml` the CLI could read them from.
 */
const AGGREGATES = [
  ['SapIntegrationSapEventLog', 'sap-event-log'],
  ['SapIntegrationSapPullRecord', 'sap-pull-record'],
  ['SapIntegrationSapPullSource', 'sap-pull-source'],
  ['SapIntegrationSapSyncError', 'sap-sync-error'],
  ['SapIntegrationSapSyncState', 'sap-sync-state'],
] as const;

/** Files of `@config/bullmq` this package ships, as barrel module names. */
const BULLMQ_MODULES = ['sap-queue.constants', 'sap-queue.module'] as const;

const QUEUES: readonly QueueRegistration[] = [
  {
    completedRetention: 'SAP_SYNC_COMPLETED_RETENTION',
    concurrency: 'SAP_SYNC_CONCURRENCY',
    failedRetention: 'SAP_SYNC_FAILED_RETENTION',
    name: 'SAP_SYNC_QUEUE',
  },
  {
    completedRetention: 'SAP_PULL_COMPLETED_RETENTION',
    concurrency: 'SAP_PULL_CONCURRENCY',
    failedRetention: 'SAP_PULL_FAILED_RETENTION',
    name: 'SAP_PULL_QUEUE',
  },
];

/**
 * Sap-integration BACKEND package installer.
 *
 * Runs after the `sap-integration` template tree has been copied by `addBackPackage`. The package
 * requires `identity` (`OAuthModule` calls `ScheduleModule.forRoot()`, which `SapIntegrationModule`
 * relies on) and `queue-manager` (the only BullMQ connection and the queue registry); this installer
 * does not check for them, the banner says so. It ships no bridge: the portal consumes its ports.
 * Responsible for:
 *
 * 1. Declaring `SapIntegrationModule` in `app.module.ts`.
 * 2. Appending the `export *` lines of its queue constants and module to `@config/bullmq/index.ts`.
 * 3. Registering both queues, their retention and their concurrency in the queue-manager registry.
 * 4. Registering the BC in both Drizzle aggregators.
 * 5. Formatting the touched files with the consumer's Prettier.
 * 6. Regenerating the GraphQL typings last.
 *
 * MUST NOT auto-run `pnpm db:generate`.
 *
 * Returns the "Next steps" banner as a string so the `add` command can print it AFTER
 * `spinner.succeed()`.
 */
export default async function install(ctx: PackageInstallerContext): Promise<string> {
  declareBackPackageModule(
    ctx,
    'SapIntegrationModule',
    '@api/sap-integration/sap-integration.module.js',
  );

  ensureBarrelExports(join(ctx.cwd, 'src', '@config', 'bullmq', 'index.ts'), BULLMQ_MODULES);
  registerQueuesInQueueRegistry(ctx, {
    constantsImportPath: '@config/bullmq/sap-queue.constants.js',
    queues: QUEUES,
  });

  const codeWriter = ctx.codeWriterFor('sap-integration');
  await codeWriter.registerBcInDrizzleAggregation('sap-integration');
  for (const [aggregateName, moduleName] of AGGREGATES) {
    // eslint-disable-next-line no-await-in-loop
    await codeWriter.registerModuleInFieldSchemaRegistry({
      aggregateName,
      boundedContextName: 'sap-integration',
      hasCustomFields: false,
      moduleName,
    });
  }

  await formatWorkspaceFiles(ctx, [
    'src/app.module.ts',
    'src/@config/bullmq/index.ts',
    'src/@app/queue-manager/queue-registry.providers.ts',
    'src/@config/drizzle/aurora-drizzle-schema.ts',
    'src/@config/drizzle/aurora-field-schemas.ts',
  ]);

  // GraphQL typings regen runs LAST: the @api/sap-integration schemas must be on disk before the
  // generator resolves their types from @api/graphql.
  await runGraphqlTypes(ctx);

  const lines = [
    'Sap-integration installed. It requires two packages, installed in this order BEFORE this one:',
    '  catalyst add identity       (IAM + OAuth + Tools; its OAuthModule starts the scheduler)',
    '  catalyst add queue-manager  (the BullMQ connection and the queue registry)',
    'Without them the project does not compile.',
    '',
    'Next steps:',
    '',
    '1. Generate the Drizzle migration with the tables of this package (backend workspace):',
    '     pnpm db:generate --name sap-integration',
    '',
    '2. Declare the SAP connection in backend/.env (outbound secrets, keep them in SOPS):',
    '     SAP_CONNECTION_TYPE, SAP_CONNECTION_BASE_URL and the credentials of that type',
    '     (public-cloud: SAP_CONNECTION_TOKEN_URL, SAP_CONNECTION_CLIENT_ID,',
    '     SAP_CONNECTION_CLIENT_SECRET; on-premise: SAP_CONNECTION_USERNAME, SAP_CONNECTION_PASSWORD).',
    '',
    '3. Restart the backend (or run pnpm dev). At boot it registers the bounded context and its',
    '   permissions in IAM; the queues sap-sync and sap-pull appear in the queue-manager panel.',
    '',
    '4. Grant sapIntegration.access and the permissions of its modules to the roles that use them,',
    '   in the IAM panel: the package does not assign permissions to roles.',
  ];
  return renderBanner(lines);
}
