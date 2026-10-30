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

/** `StorageAccountModule` registers and exports both adapters, so the entries carry none. */
const SUPPLIER_MODULE = {
  importPath: '@api/storage-account/storage-account.module.js',
  name: 'StorageAccountModule',
};

const FILE_MANAGER_BRIDGE: BridgeEntry = {
  bridge: 'storageAccountFileManagerBridge',
  supplierModule: SUPPLIER_MODULE,
  token: {
    importPath: '@bridges/storage-account/file-manager/index.js',
    name: 'STORAGE_ACCOUNT_FILE_MANAGER',
  },
};

const SIGNED_URL_BRIDGE: BridgeEntry = {
  bridge: 'storageAccountSignedUrlBridge',
  supplierModule: SUPPLIER_MODULE,
  token: {
    importPath: '@bridges/storage-account/signed-url/index.js',
    name: 'STORAGE_ACCOUNT_SIGNED_URL',
  },
};

/**
 * Storage Account BACKEND package installer.
 *
 * Runs after the `storage-account` template tree has been copied by `addBackPackage`. The package
 * requires `identity`; this installer does not check for it, the banner says so. Backend only. The
 * bounded context owns no tables, so no Drizzle file is touched. Responsible for:
 *
 * 1. Declaring `StorageAccountModule` in `app.module.ts`.
 * 2. Importing the module in `BridgesModule`, registering the two bridges and exporting the two
 *    port tokens (the module provides the adapters), then the bridge files in the
 *    `@bridges/providers/index.ts` barrel.
 * 3. Formatting the touched files with the consumer's Prettier.
 * 4. Regenerating the GraphQL typings last.
 *
 * Returns the "Next steps" banner as a string so the `add` command can print it AFTER
 * `spinner.succeed()`.
 */
export default async function install(ctx: PackageInstallerContext): Promise<string> {
  declareBackPackageModule(
    ctx,
    'StorageAccountModule',
    '@api/storage-account/storage-account.module.js',
  );

  const bridgesModule = ctx.sourceFile('@bridges', 'bridges.module.ts');
  wireBridgeEntry(bridgesModule, FILE_MANAGER_BRIDGE);
  wireBridgeEntry(bridgesModule, SIGNED_URL_BRIDGE);
  ensureBridgesProvidersExports(ctx.cwd, [
    'storage-account-file-manager.bridge',
    'storage-account-signed-url.bridge',
  ]);

  await formatWorkspaceFiles(ctx, [
    'src/app.module.ts',
    'src/@bridges/bridges.module.ts',
    'src/@bridges/providers/index.ts',
  ]);

  // GraphQL typings regen runs LAST: the @api/storage-account schemas must be on disk before the
  // generator resolves their types from @api/graphql.
  await runGraphqlTypes(ctx);

  const lines = [
    'Storage Account installed. It requires the identity package (IAM + OAuth + Tools): it',
    'registers its bounded context and permissions in IAM. Install it BEFORE this one with',
    '`catalyst add identity`; without it the project does not compile.',
    '',
    'Next steps:',
    '',
    '1. Declare STORAGE_ACCOUNT_PRIVATE_PATH in backend/.env: the folder of the private files,',
    '   relative to the backend workspace. Without it every private upload, read and delete fails.',
    '',
    '2. Restart the backend (or run pnpm dev). At boot it registers the bounded context and its',
    '   permissions in IAM. The package owns no tables: there is no migration to generate.',
    '',
    '3. Grant storageAccount.fileManager.upload, storageAccount.fileManager.get and',
    '   storageAccount.fileManager.copy to the roles that use them, in the IAM panel: the package',
    '   does not assign permissions to roles.',
  ];
  return renderBanner(lines);
}
