import type { PackageInstallerContext } from '../package-installer.js';

import {
  declareBackPackageModule,
  runGraphqlTypes,
} from '../package-helpers.js';

export default async function install(ctx: PackageInstallerContext): Promise<void> {
  await ctx.install(['@nestjs/bullmq', 'bullmq', 'ioredis']);

  declareBackPackageModule(ctx, 'QueueManagerModule', '@api/queue-manager/queue-manager.module.js');

  await runGraphqlTypes(ctx);
}
