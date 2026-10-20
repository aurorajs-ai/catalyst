import type { PackageInstallerContext } from '../package-installer.js';

import {
  declareBackPackageModule,
  formatWorkspaceFiles,
  renderBanner,
  runGraphqlTypes,
} from '../package-helpers.js';

/**
 * The aggregates of the `reporting` bounded context, as `registerModuleInFieldSchemaRegistry`
 * takes them. Declared here because the package ships no `*.aurora.yaml` the CLI could read them from.
 */
const AGGREGATES = [
  ['ReportingReport', 'report'],
  ['ReportingReportCategory', 'report-category'],
  ['ReportingReportFavorite', 'report-favorite'],
] as const;

/**
 * The relations from `reporting` tables to `iam_account`. Each per-BC `defineRelations` sees only
 * its own tables, so they live in `crossBcRelations`; without them Drizzle crashes eager-loading
 * `favorites` / `account` on an undeclared relation.
 */
const CROSS_BC_RELATIONS = [
  {
    ownerBoundedContextCamelCase: 'reporting',
    ownerKey: 'reportingReport',
    relation: {
      expression:
        'r.many.iamAccount({ from: r.reportingReport.id.through(r.reportingReportFavorite.reportId), to: r.iamAccount.id.through(r.reportingReportFavorite.accountId) })',
      label: 'favorites',
    },
  },
  {
    ownerBoundedContextCamelCase: 'reporting',
    ownerKey: 'reportingReportFavorite',
    relation: {
      expression: 'r.one.iamAccount({ from: r.reportingReportFavorite.accountId, to: r.iamAccount.id })',
      label: 'account',
    },
  },
] as const;

/**
 * Reporting BACKEND package installer.
 *
 * Runs after the `reporting` template tree has been copied by `addBackPackage`. The package
 * requires `identity` (IAM accounts); this installer does not check for it, the banner says so.
 * Responsible for:
 *
 * 1. Declaring `ReportingModule` in `app.module.ts`. It owns the single `ReportEngineModule.forRoot()`
 *    and the system-report loader: the cubes other packages contribute with `forFeature`
 *    (`production-planning`, `identity`) are discovered at boot, in whatever order the packages
 *    were installed.
 * 2. Registering the BC in both Drizzle aggregators and declaring its two relations to `iam_account`.
 * 3. Formatting the touched files with the consumer's Prettier.
 * 4. Regenerating the GraphQL typings last.
 *
 * MUST NOT auto-run `pnpm db:generate`.
 *
 * Returns the "Next steps" banner as a string so the `add` command can print it AFTER
 * `spinner.succeed()`.
 */
export default async function install(ctx: PackageInstallerContext): Promise<string> {
  declareBackPackageModule(ctx, 'ReportingModule', '@api/reporting/reporting.module.js');

  const codeWriter = ctx.codeWriterFor('reporting');
  await codeWriter.registerBcInDrizzleAggregation('reporting');
  for (const [aggregateName, moduleName] of AGGREGATES) {
    // eslint-disable-next-line no-await-in-loop
    await codeWriter.registerModuleInFieldSchemaRegistry({
      aggregateName,
      boundedContextName: 'reporting',
      hasCustomFields: false,
      moduleName,
    });
  }

  // A fresh writer re-reads the file the calls above just saved; `ctx.sourceFile` would hand back
  // the snapshot preloaded at context creation and overwrite those spreads.
  await ctx.codeWriterFor('reporting').upsertCrossBcRelationEntries([...CROSS_BC_RELATIONS]);

  await formatWorkspaceFiles(ctx, [
    'src/app.module.ts',
    'src/@config/drizzle/aurora-drizzle-schema.ts',
    'src/@config/drizzle/aurora-field-schemas.ts',
  ]);

  // GraphQL typings regen runs LAST: the @api/reporting schemas must be on disk before the
  // generator resolves their types from @api/graphql.
  await runGraphqlTypes(ctx);

  const lines = [
    'Reporting installed. It requires the identity package (IAM + OAuth + Tools): its reports and',
    'favorites relate to IAM accounts. Install it BEFORE this one with `catalyst add identity`;',
    'without it the project does not compile.',
    '',
    'Next steps:',
    '',
    '1. Generate the Drizzle migration with the tables of this package (backend workspace):',
    '     pnpm db:generate --name reporting',
    '',
    '2. Restart the backend (or run pnpm dev). At boot it registers the bounded context and its',
    '   permissions in IAM, seeds the report categories, and converges the system reports that',
    '   the installed packages declare on their cubes (identity, production-planning).',
    '',
    '3. Grant reporting.access and the permissions of its modules to the roles that use them: the',
    '   package does not assign permissions to roles.',
    '',
    '4. In production the backend refuses to boot unless REPORTS_DATABASE_USER names a dedicated',
    '   read-only database role; set its REPORTS_DATABASE_PASSWORD too (optionally',
    '   REPORTS_DATABASE_HOST / REPORTS_DATABASE_SCHEMA / REPORTS_DATABASE_PORT). In development it',
    '   falls back to the main DATABASE_* connection. With the Coolify provider, `catalyst provision`',
    '   creates that role (CONNECT, USAGE and SELECT on public, plus default SELECT on future tables)',
    '   when the environment file declares both REPORTS_DATABASE_USER and REPORTS_DATABASE_PASSWORD',
    '   and the environment has a `back.database`; then REPORTS_DATABASE_HOST must not be declared and',
    '   PORT / SCHEMA, if declared, must equal the main ones. Any other database: create the role yourself.',
  ];
  return renderBanner(lines);
}
