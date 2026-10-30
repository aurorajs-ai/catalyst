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

/**
 * The adapter lives with this package, not with `common` (HR-BRIDGES-003, E3): `common` installs
 * without it. `CommonModule` only supplies the services the adapter injects.
 */
const GEOGRAPHY_READER_BRIDGE: BridgeEntry = {
  adapter: {
    importPath: '@bridges/fiscal/geography/adapters/index.js',
    name: 'CommonGeographyReaderAdapter',
  },
  bridge: 'fiscalGeographyReaderBridge',
  supplierModule: { importPath: '@api/common/common.module.js', name: 'CommonModule' },
  token: {
    importPath: '@bridges/fiscal/geography/index.js',
    name: 'FISCAL_GEOGRAPHY_READER',
  },
};

/**
 * The aggregates of the `fiscal` bounded context, as `registerModuleInFieldSchemaRegistry` takes
 * them. Declared here because the package ships no `*.aurora.yaml` the CLI could read them from.
 */
const AGGREGATES = [
  ['FiscalPosition', 'position'],
  ['FiscalTax', 'tax'],
  ['FiscalTaxGroup', 'tax-group'],
  ['FiscalTaxPosition', 'tax-position'],
] as const;

/**
 * The relations from `fiscal_tax` to `common`. Each per-BC `defineRelations` sees only its own
 * tables, so they live in `crossBcRelations`; without them Drizzle crashes eager-loading
 * `country` / `administrativeAreaLevel1` on an undeclared relation.
 */
const CROSS_BC_RELATIONS = [
  {
    ownerBoundedContextCamelCase: 'fiscal',
    ownerKey: 'fiscalTax',
    relation: {
      expression:
        'r.one.commonAdministrativeAreaLevel1({ from: r.fiscalTax.administrativeAreaLevel1Id, to: r.commonAdministrativeAreaLevel1.id })',
      label: 'administrativeAreaLevel1',
    },
  },
  {
    ownerBoundedContextCamelCase: 'fiscal',
    ownerKey: 'fiscalTax',
    relation: {
      expression: 'r.one.commonCountry({ from: r.fiscalTax.countryId, to: r.commonCountry.id })',
      label: 'country',
    },
  },
] as const;

/**
 * Fiscal BACKEND package installer.
 *
 * Runs after the `fiscal` template tree has been copied by `addBackPackage`. The package requires
 * `identity` and `common` (the tax field-schema and DTO reference `common`, and the fiscal catalog
 * seeder reads its countries); this installer does not check for them, the banner says so.
 * Responsible for:
 *
 * 1. Declaring `FiscalModule` in `app.module.ts`.
 * 2. Importing `CommonModule` in `BridgesModule`, registering the geography adapter and its bridge
 *    and exporting the port token, then the bridge file in the `@bridges/providers/index.ts` barrel.
 * 3. Registering the BC in both Drizzle aggregators and declaring its two relations to `common`.
 * 4. Formatting the touched files with the consumer's Prettier.
 * 5. Regenerating the GraphQL typings last.
 *
 * MUST NOT auto-run `pnpm db:generate`.
 *
 * Returns the "Next steps" banner as a string so the `add` command can print it AFTER
 * `spinner.succeed()`.
 */
export default async function install(ctx: PackageInstallerContext): Promise<string> {
  declareBackPackageModule(ctx, 'FiscalModule', '@api/fiscal/fiscal.module.js');

  wireBridgeEntry(ctx.sourceFile('@bridges', 'bridges.module.ts'), GEOGRAPHY_READER_BRIDGE);
  ensureBridgesProvidersExports(ctx.cwd, ['fiscal-geography-reader.bridge']);

  const codeWriter = ctx.codeWriterFor('fiscal');
  await codeWriter.registerBcInDrizzleAggregation('fiscal');
  for (const [aggregateName, moduleName] of AGGREGATES) {
    // eslint-disable-next-line no-await-in-loop
    await codeWriter.registerModuleInFieldSchemaRegistry({
      aggregateName,
      boundedContextName: 'fiscal',
      hasCustomFields: false,
      moduleName,
    });
  }

  // A fresh writer re-reads the file the calls above just saved; `ctx.sourceFile` would hand back
  // the snapshot preloaded at context creation and overwrite those spreads.
  await ctx.codeWriterFor('fiscal').upsertCrossBcRelationEntries([...CROSS_BC_RELATIONS]);

  await formatWorkspaceFiles(ctx, [
    'src/app.module.ts',
    'src/@bridges/bridges.module.ts',
    'src/@bridges/providers/index.ts',
    'src/@config/drizzle/aurora-drizzle-schema.ts',
    'src/@config/drizzle/aurora-field-schemas.ts',
  ]);

  // GraphQL typings regen runs LAST: the @api/fiscal schemas must be on disk before the generator
  // resolves their types from @api/graphql.
  await runGraphqlTypes(ctx);

  const lines = [
    'Fiscal installed. It requires two packages, installed in this order BEFORE this one:',
    '  catalyst add identity   (IAM + OAuth + Tools)',
    '  catalyst add common     (countries and administrative areas the taxes reference)',
    'Without them the project does not compile.',
    '',
    'Next steps:',
    '',
    '1. Generate the Drizzle migration with the tables of this package (backend workspace):',
    '     pnpm db:generate --name fiscal',
    '',
    '2. Restart the backend (or run pnpm dev). At boot it registers the bounded context and its',
    '   permissions in IAM and seeds the fiscal catalog from the countries of common.',
    '',
    '3. Grant fiscal.access and the permissions of its modules to the roles that use them, in the',
    '   IAM panel: the package does not assign permissions to roles.',
  ];
  return renderBanner(lines);
}
