import type { PackageInstallerContext } from '../package-installer.js';

import {
  declareBackPackageModule,
  formatWorkspaceFiles,
  renderBanner,
  runGraphqlTypes,
} from '../package-helpers.js';

/**
 * The aggregates of the `dashboard` bounded context, as `registerModuleInFieldSchemaRegistry`
 * takes them. Declared here because the package ships no `*.aurora.yaml` the CLI could read them from.
 */
const AGGREGATES = [
  ['DashboardLayout', 'layout'],
  ['DashboardLayoutItem', 'layout-item'],
] as const;

/**
 * Dashboard BACKEND package installer.
 *
 * Runs after the `dashboard` template tree has been copied by `addBackPackage`. The package
 * requires `identity` (its field schemas and current-account lookup import `@app/iam`); this
 * installer does not check for it, the banner says so. Responsible for:
 *
 * 1. Declaring `DashboardModule` in `app.module.ts`.
 * 2. Registering the BC in both Drizzle aggregators and in the field-schema registry.
 * 3. Formatting the touched files with the consumer's Prettier.
 * 4. Regenerating the GraphQL typings last.
 *
 * It registers no widget: each package that publishes widgets registers its own.
 *
 * MUST NOT auto-run `pnpm db:generate`.
 *
 * Returns the "Next steps" banner as a string so the `add` command can print it AFTER
 * `spinner.succeed()`.
 */
export default async function install(ctx: PackageInstallerContext): Promise<string> {
  declareBackPackageModule(ctx, 'DashboardModule', '@api/dashboard/dashboard.module.js');

  const codeWriter = ctx.codeWriterFor('dashboard');
  await codeWriter.registerBcInDrizzleAggregation('dashboard');
  for (const [aggregateName, moduleName] of AGGREGATES) {
    // eslint-disable-next-line no-await-in-loop
    await codeWriter.registerModuleInFieldSchemaRegistry({
      aggregateName,
      boundedContextName: 'dashboard',
      hasCustomFields: false,
      moduleName,
    });
  }

  await formatWorkspaceFiles(ctx, [
    'src/app.module.ts',
    'src/@config/drizzle/aurora-drizzle-schema.ts',
    'src/@config/drizzle/aurora-field-schemas.ts',
  ]);

  // GraphQL typings regen runs LAST: the @api/dashboard schemas must be on disk before the
  // generator resolves their types from @api/graphql.
  await runGraphqlTypes(ctx);

  const lines = [
    'Dashboard installed. It requires the identity package (IAM + OAuth + Tools): its layouts',
    'belong to IAM accounts. Install it BEFORE this one with `catalyst add identity`; without it',
    'the project does not compile.',
    '',
    'Next steps:',
    '',
    '1. Generate the Drizzle migration with the tables of this package (backend workspace):',
    '     pnpm db:generate --name dashboard',
    '',
    '2. Restart the backend (or run pnpm dev). At boot it registers the bounded context and its',
    '   permissions in IAM.',
    '',
    '3. Grant dashboard.layout.access and the permissions of its modules to the roles that use',
    '   them: the package does not assign permissions to roles, so until then the Dashboard item',
    '   stays hidden from everyone.',
  ];
  return renderBanner(lines);
}
