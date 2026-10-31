import { join } from 'node:path';

import type { PackageInstallerContext } from '../package-installer.js';

import {
  BULLMQ_RUNTIME_DEPENDENCIES,
  declareBackPackageModule,
  ensureBarrelExports,
  formatWorkspaceFiles,
  renderBanner,
  runGraphqlTypes,
} from '../package-helpers.js';

export default async function install(ctx: PackageInstallerContext): Promise<string> {
  // bullmq and @bull-board/api: pinned to the versions of the reference backend
  // (`backend/package.json`). The shipped code reads the Redis client through
  // `Queue.getBackend()`, which bullmq 5 lacks, and the scaffold strips both, so this package owns them.
  // @bull-board/api stays on 9.9: 9.10 depends on valibot, an optional peer of drizzle-orm, which
  // forks drizzle-orm into a second copy in the monorepo (`pnpm test:peer-singleton` fails).
  await ctx.install([...BULLMQ_RUNTIME_DEPENDENCIES, '@bull-board/api@~9.9.0', 'ioredis']);

  declareBackPackageModule(ctx, 'QueueManagerModule', '@api/queue-manager/queue-manager.module.js');

  // The load sweep imports its queue constants from the barrel, which the scaffold ships empty.
  ensureBarrelExports(join(ctx.cwd, 'src', '@config', 'bullmq', 'index.ts'), ['queue-manager-queue.constants']);

  const codeWriter = ctx.codeWriterFor('queue-manager');
  await codeWriter.registerBcInDrizzleAggregation('queue-manager');
  await codeWriter.registerModuleInFieldSchemaRegistry({
    aggregateName: 'QueueManagerQueueLoadSnapshot',
    boundedContextName: 'queue-manager',
    hasCustomFields: false,
    moduleName: 'queue-load-snapshot',
  });

  await formatWorkspaceFiles(ctx, [
    'src/app.module.ts',
    'src/@config/bullmq/index.ts',
    'src/@config/drizzle/aurora-drizzle-schema.ts',
    'src/@config/drizzle/aurora-field-schemas.ts',
  ]);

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
    '2. Generate the Drizzle migration with the queue load snapshot table (backend workspace):',
    '     pnpm db:generate --name queue-manager',
    '   Without it the load sweep fails every five minutes.',
    '',
    '3. Restart the backend (or run pnpm dev).',
  ]);
}
