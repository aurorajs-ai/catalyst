import type { PackageInstallerContext } from '../package-installer.js';

import {
  addScheduleModule,
  declareBackPackageModule,
  runGraphqlTypes,
} from '../package-helpers.js';

export default async function install(ctx: PackageInstallerContext): Promise<void> {
  await ctx.install(['@nestjs/bullmq', 'bullmq', 'ioredis']);

  declareBackPackageModule(ctx, 'QueueManagerModule', '@app/modules/queue-manager/queue-manager.module');
  addScheduleModule(ctx);

  await runGraphqlTypes(ctx);
}
