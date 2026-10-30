import type { PackageInstallerContext } from '../package-installer.js';

import {
  declareBackPackageModule,
  formatWorkspaceFiles,
  renderBanner,
  runGraphqlTypes,
} from '../package-helpers.js';

/**
 * The aggregates of the `common` bounded context, as `registerModuleInFieldSchemaRegistry` takes
 * them. Declared here because the package ships no `*.aurora.yaml` the CLI could read them from.
 */
const AGGREGATES = [
  ['CommonAdministrativeAreaLevel1', 'administrative-area-level-1'],
  ['CommonAdministrativeAreaLevel2', 'administrative-area-level-2'],
  ['CommonAdministrativeAreaLevel3', 'administrative-area-level-3'],
  ['CommonCountry', 'country'],
  ['CommonLang', 'lang'],
] as const;

/**
 * Common BACKEND package installer.
 *
 * Runs after the `common` template tree has been copied by `addBackPackage`. The package requires
 * `identity`; this installer does not check for it, the banner says so. Responsible for:
 *
 * 1. Declaring `CommonModule` in `app.module.ts`.
 * 2. Registering the BC in both Drizzle aggregators (it owns no cross-BC relation).
 * 3. Formatting the touched files with the consumer's Prettier.
 * 4. Regenerating the GraphQL typings last.
 *
 * MUST NOT swap the language adapter in `SharedModule` or `@config/lang`: adopting the `CommonLang`
 * table adapter is the project's decision (`catalyst-provider-composition`). MUST NOT auto-run
 * `pnpm db:generate`.
 *
 * Returns the "Next steps" banner as a string so the `add` command can print it AFTER
 * `spinner.succeed()`.
 */
export default async function install(ctx: PackageInstallerContext): Promise<string> {
  declareBackPackageModule(ctx, 'CommonModule', '@api/common/common.module.js');

  const codeWriter = ctx.codeWriterFor('common');
  await codeWriter.registerBcInDrizzleAggregation('common');
  for (const [aggregateName, moduleName] of AGGREGATES) {
    // eslint-disable-next-line no-await-in-loop
    await codeWriter.registerModuleInFieldSchemaRegistry({
      aggregateName,
      boundedContextName: 'common',
      hasCustomFields: false,
      moduleName,
    });
  }

  await formatWorkspaceFiles(ctx, [
    'src/app.module.ts',
    'src/@config/drizzle/aurora-drizzle-schema.ts',
    'src/@config/drizzle/aurora-field-schemas.ts',
  ]);

  // GraphQL typings regen runs LAST: the @api/common schemas must be on disk before the generator
  // resolves their types from @api/graphql.
  await runGraphqlTypes(ctx);

  const lines = [
    'Common installed. It requires the identity package (IAM + OAuth + Tools): it registers its',
    'bounded context and permissions in IAM. Install it BEFORE this one with',
    '`catalyst add identity`; without it the project does not compile.',
    '',
    'Next steps:',
    '',
    '1. Generate the Drizzle migration with the tables of this package (backend workspace):',
    '     pnpm db:generate --name common',
    '',
    '2. Restart the backend (or run pnpm dev). At boot it registers the bounded context and its',
    '   permissions in IAM and seeds the languages, countries and administrative areas.',
    '',
    '3. Grant common.access and the permissions of its modules to the roles that use them, in the',
    '   IAM panel: the package does not assign permissions to roles.',
    '',
    'The language adapter is left as it was (JSON). Adopting the CommonLang table adapter is a',
    'project decision: see the catalyst-provider-composition skill.',
  ];
  return renderBanner(lines);
}
