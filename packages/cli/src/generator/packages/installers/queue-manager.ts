import type { PackageInstallerContext } from '../package-installer.js';

import {
  declareBackPackageModule,
  renderBanner,
  runGraphqlTypes,
} from '../package-helpers.js';

export default async function install(ctx: PackageInstallerContext): Promise<string> {
  // bullmq and @bull-board/api: pinned to the versions of the reference backend
  // (`backend/package.json`). The shipped code compiles against bullmq 5 (bullmq 6 removes
  // `Queue.client`), and the scaffold strips both, so this package owns them.
  await ctx.install(['@nestjs/bullmq', 'bullmq@^5.79.0', '@bull-board/api@^8.0.1', 'ioredis']);

  declareBackPackageModule(ctx, 'QueueManagerModule', '@api/queue-manager/queue-manager.module.js');

  await runGraphqlTypes(ctx);

  return renderBanner([
    'Queue Manager installed.',
    '',
    'Next steps:',
    '',
    '1. Declare the Redis connection in backend/.env when it differs from the defaults',
    '   (127.0.0.1, port 6379, no password):',
    '     REDIS_HOST, REDIS_PORT, REDIS_PASSWORD',
    '',
    '2. Restart the backend (or run pnpm dev).',
  ]);
}
