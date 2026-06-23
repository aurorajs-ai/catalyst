/**
 * Publish backend Hub package to aurora-catalyst-cli.
 *
 * Standalone ESM script — run with: node scripts/packager/backend/hub.mjs
 */
import fse from 'fs-extra';
import { cleanPublish, cleanSourceDirectory, copyIfExists, copyToCLI } from '../lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = '../aurora-catalyst-cli/src/templates/backend/packages/hub';

// ── Reusable functions ──────────────────────────────────────

async function copyHub() {
  await Promise.all([
    fse.copy('backend/src/@api/hub', `${PUBLISH}/src/@api/hub`),
    fse.copy('backend/src/@app/hub', `${PUBLISH}/src/@app/hub`),
    // Hub consumes these cross-BC ports; the consumer ships the bridge wiring
    // (the adapters travel with the iam / o-auth packages).
    fse.copy('backend/src/@bridges/providers/iam-bounded-context-writer.bridge.ts', `${PUBLISH}/src/@bridges/providers/iam-bounded-context-writer.bridge.ts`),
    fse.copy('backend/src/@bridges/providers/iam-permission-writer.bridge.ts', `${PUBLISH}/src/@bridges/providers/iam-permission-writer.bridge.ts`),
    fse.copy('backend/src/@bridges/providers/o-auth-application-provisioner.bridge.ts', `${PUBLISH}/src/@bridges/providers/o-auth-application-provisioner.bridge.ts`),
    // Optional artifacts — not every BC ships acceptance tests / postman collections.
    copyIfExists('backend/test/acceptance/hub', `${PUBLISH}/test/acceptance/hub`),
    copyIfExists('backend/postman/hub', `${PUBLISH}/postman/hub`),
  ]);
  console.log('✓ Copied hub files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyHub();
await copyToCLI(PUBLISH, CLI_DEST);
cleanPublish(PUBLISH);

console.log('\n🏁 Backend Hub package published successfully');
