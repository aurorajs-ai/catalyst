/**
 * Publish backend sap-integration package to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/backend/sap-integration.mjs
 *
 * Straight copy (no neutralization). The package requires `identity` (`OAuthModule` calls
 * `ScheduleModule.forRoot()`, which `SapIntegrationModule` relies on) and `queue-manager` (the only
 * `BullModule.forRootAsync`), which its installer banner states. The adapter for the portal's
 * pull-queue port ships with the portal, never here (HR-BRIDGES-003, E3).
 *
 * `@config/bullmq/sap-queue.*` ships, the reference `@config/bullmq/index.ts` never: it also exports
 * the portal's queues. The installer appends this package's `export *` lines to the consumer's barrel.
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
const CLI_DEST = 'packages/cli/src/templates/backend/packages/sap-integration';

const QUEUE_CONFIG_FILES = ['constants', 'module', 'module.spec'];

// ── Reusable functions ──────────────────────────────────────

async function copySapIntegration() {
  await Promise.all([
    fse.copy('backend/src/@api/sap-integration', `${PUBLISH}/src/@api/sap-integration`),
    fse.copy('backend/src/@app/sap-integration', `${PUBLISH}/src/@app/sap-integration`),
    fse.copy('backend/src/@bridges/sap-integration', `${PUBLISH}/src/@bridges/sap-integration`),
    ...QUEUE_CONFIG_FILES.map((file) =>
      fse.copy(
        `backend/src/@config/bullmq/sap-queue.${file}.ts`,
        `${PUBLISH}/src/@config/bullmq/sap-queue.${file}.ts`,
      ),
    ),
    // Optional artifacts — not every BC ships acceptance tests / postman collections.
    copyIfExists('backend/test/acceptance/sap-integration', `${PUBLISH}/test/acceptance/sap-integration`),
    copyIfExists('backend/postman/sap-integration', `${PUBLISH}/postman/sap-integration`),
  ]);
  console.log('✓ Copied sap-integration files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copySapIntegration();
await copyToCLI(PUBLISH, CLI_DEST);
writeBusinessRulesSidecar({ boundedContext: 'sap-integration' });
writeManualSidecar({ boundedContext: 'sap-integration' });
cleanPublish(PUBLISH);

console.log('\n🏁 Backend sap-integration package published successfully');
