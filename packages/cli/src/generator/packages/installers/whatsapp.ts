import type { PackageInstallerContext } from '../package-installer.js';

import { declareBackPackageModule, runGraphqlTypes } from '../package-helpers.js';

export default async function install(ctx: PackageInstallerContext): Promise<void> {
  declareBackPackageModule(ctx, 'WhatsappModule', '@app/modules/whatsapp/whatsapp.module.js');
  await runGraphqlTypes(ctx);
}
