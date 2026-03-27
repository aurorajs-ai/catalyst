import type { PackageInstallerContext } from '../package-installer.js';

import { DecoratorDriver } from '../../engine/code-writer/drivers/decorator.driver.js';
import { ImportDriver } from '../../engine/code-writer/drivers/import.driver.js';
import {
  changeSharedModuleAdapter,
  declareBackPackageModule,
  runGraphqlTypes,
} from '../package-helpers.js';

export default async function install(ctx: PackageInstallerContext): Promise<void> {
  declareBackPackageModule(ctx, 'CommonModule', '@app/modules/common/common.module');

  // shared.module: change CoreGetLangsService adapter
  const sharedModule = ctx.sourceFile('app', 'shared.module.ts');
  changeSharedModuleAdapter(
    sharedModule,
    'providers',
    'CoreGetLangsService',
    'CommonGetLangsService',
    '@app/modules/common/lang/application/get/common-get-langs.service',
    ['CommonGetLangsService'],
  );

  // shared.module: add CommonAttachmentsService to providers and exports
  ImportDriver.createImportItems(
    sharedModule,
    '@app/modules/common/attachment/application/common-attachments.service',
    ['CommonAttachmentsService'],
  );
  DecoratorDriver.addModuleDecoratorProperty(
    sharedModule,
    'SharedModule',
    'Module',
    'providers',
    'CommonAttachmentsService',
  );
  DecoratorDriver.addModuleDecoratorProperty(
    sharedModule,
    'SharedModule',
    'Module',
    'exports',
    'CommonAttachmentsService',
  );

  sharedModule.saveSync();

  await runGraphqlTypes(ctx);
}
