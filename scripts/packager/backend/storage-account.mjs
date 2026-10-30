/**
 * Publish backend storage-account package to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/backend/storage-account.mjs
 *
 * Straight copy (no neutralization). The package requires `identity`, which its installer banner
 * states. Backend only: the bounded context has no frontend app. The composition point
 * `@config/storage-account` is imported only by `StorageAccountModule`, so it travels with it.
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
const CLI_DEST = 'packages/cli/src/templates/backend/packages/storage-account';

// ── Reusable functions ──────────────────────────────────────

async function copyStorageAccount() {
  await Promise.all([
    fse.copy('backend/src/@api/storage-account', `${PUBLISH}/src/@api/storage-account`),
    fse.copy('backend/src/@app/storage-account', `${PUBLISH}/src/@app/storage-account`),
    fse.copy('backend/src/@bridges/storage-account', `${PUBLISH}/src/@bridges/storage-account`),
    fse.copy('backend/src/@config/storage-account', `${PUBLISH}/src/@config/storage-account`),
    fse.copy(
      'backend/src/@bridges/providers/storage-account-file-manager.bridge.ts',
      `${PUBLISH}/src/@bridges/providers/storage-account-file-manager.bridge.ts`,
    ),
    fse.copy(
      'backend/src/@bridges/providers/storage-account-signed-url.bridge.ts',
      `${PUBLISH}/src/@bridges/providers/storage-account-signed-url.bridge.ts`,
    ),
    // Optional artifacts — not every BC ships acceptance tests / postman collections.
    copyIfExists('backend/test/acceptance/storage-account', `${PUBLISH}/test/acceptance/storage-account`),
    copyIfExists('backend/postman/storage-account', `${PUBLISH}/postman/storage-account`),
  ]);
  console.log('✓ Copied storage-account files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyStorageAccount();
await copyToCLI(PUBLISH, CLI_DEST);
writeBusinessRulesSidecar({ boundedContext: 'storage-account' });
writeManualSidecar({ boundedContext: 'storage-account' });
cleanPublish(PUBLISH);

console.log('\n🏁 Backend storage-account package published successfully');
