/**
 * Publish backend OAuth package to aurora-catalyst-cli.
 *
 * Standalone ESM script — run with: node scripts/packager/backend/o-auth.mjs
 */
import fse from 'fs-extra';
import { cleanPublish, cleanSourceDirectory, copyIfExists, copyToCLI } from '../lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = '../aurora-catalyst-cli/src/templates/backend/packages/o-auth';

// ── Reusable functions ──────────────────────────────────────

async function copyOAuth() {
  await Promise.all([
    fse.copy('backend/src/@api/o-auth', `${PUBLISH}/src/@api/o-auth`),
    fse.copy('backend/src/@app/o-auth', `${PUBLISH}/src/@app/o-auth`),
    fse.copy('backend/src/@bridges/o-auth', `${PUBLISH}/src/@bridges/o-auth`),
    fse.copy('backend/src/@bridges/providers/iam-client-reader.bridge.ts', `${PUBLISH}/src/@bridges/providers/iam-client-reader.bridge.ts`),
    // Optional artifacts — not every BC ships acceptance tests / postman collections.
    copyIfExists('backend/test/acceptance/o-auth', `${PUBLISH}/test/acceptance/o-auth`),
    copyIfExists('backend/postman/o-auth', `${PUBLISH}/postman/o-auth`),
  ]);
  console.log('✓ Copied o-auth files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyOAuth();
await copyToCLI(PUBLISH, CLI_DEST);
cleanPublish(PUBLISH);

console.log('\n🏁 Backend OAuth package published successfully');
