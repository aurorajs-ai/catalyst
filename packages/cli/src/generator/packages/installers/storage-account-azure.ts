import type { PackageInstallerContext } from '../package-installer.js';

import { changeSharedModuleAdapter, runGraphqlTypes } from '../package-helpers.js';

export default async function install(ctx: PackageInstallerContext): Promise<void> {
  await ctx.install(['@azure/storage-blob']);

  const sharedModule = ctx.sourceFile('app', 'shared.module.ts');

  changeSharedModuleAdapter(
    sharedModule,
    'providers',
    'FileManagerService',
    'AzureBlobFileManagerService',
    '@app/modules/storage-account-azure/file-manager/application/azure-blob-file-manager.service.js',
    ['AzureBlobFileManagerService'],
  );

  changeSharedModuleAdapter(
    sharedModule,
    'providers',
    'SasService',
    'AzureBlobSasService',
    '@app/modules/storage-account-azure/sas/application/azure-blob-sas.service.js',
    ['AzureBlobSasService'],
  );

  sharedModule.saveSync();

  await runGraphqlTypes(ctx);
}
