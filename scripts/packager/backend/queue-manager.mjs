/**
 * Publish backend queue-manager package to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/backend/queue-manager.mjs
 *
 * The tree is copied as the reference backend holds it, with no rewrite: the inspectable-queue
 * registry is built at boot from the queues each bounded context declares with
 * `QueueDeclarationModule.forFeature` (framework module `@aurora/modules/queue-declaration`, shipped
 * in the scaffold), so it names no queue of another package and its specs import none.
 *
 * The BullMQ runtime deps (@nestjs/bullmq, bullmq, ioredis) are NOT this script's
 * concern: the CLI installer (src/generator/packages/installers/queue-manager.ts)
 * adds them when the package is selected.
 */
import fse from 'fs-extra';
import {
  cleanPublish,
  cleanSourceDirectory,
  copyIfExists,
  copyToCLI,
  writeBusinessRulesSidecar,
  writeManualSidecar,
} from '../lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = 'packages/cli/src/templates/backend/packages/queue-manager';

// ── Reusable functions ──────────────────────────────────────

async function copyQueueManager() {
  await Promise.all([
    fse.copy('backend/src/@api/queue-manager', `${PUBLISH}/src/@api/queue-manager`),
    fse.copy('backend/src/@app/queue-manager', `${PUBLISH}/src/@app/queue-manager`),
    // The load sweep's own queue; the installer adds it to the @config/bullmq barrel.
    fse.copy(
      'backend/src/@config/bullmq/queue-manager-queue.constants.ts',
      `${PUBLISH}/src/@config/bullmq/queue-manager-queue.constants.ts`,
    ),
    // Optional artifacts — not every BC ships acceptance tests / postman collections.
    copyIfExists('backend/test/acceptance/queue-manager', `${PUBLISH}/test/acceptance/queue-manager`),
    copyIfExists('backend/postman/queue-manager', `${PUBLISH}/postman/queue-manager`),
  ]);
  console.log('✓ Copied queue-manager files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyQueueManager();
await copyToCLI(PUBLISH, CLI_DEST);
writeBusinessRulesSidecar({ boundedContext: 'queue-manager' });
writeManualSidecar({ boundedContext: 'queue-manager' });
cleanPublish(PUBLISH);

console.log('\n🏁 Backend queue-manager package published successfully');
