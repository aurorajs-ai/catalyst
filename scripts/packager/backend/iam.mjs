/**
 * Publish backend IAM package to aurora-catalyst-cli.
 *
 * Standalone ESM script — run with: node scripts/packager/backend/iam.mjs
 */
import fse from 'fs-extra';
import { cleanPublish, cleanSourceDirectory, copyIfExists, copyToCLI } from '../lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = '../aurora-catalyst-cli/src/templates/backend/packages/iam';

// ── Reusable functions ──────────────────────────────────────

async function copyIam() {
  await Promise.all([
    fse.copy('backend/src/@api/iam', `${PUBLISH}/src/@api/iam`),
    fse.copy('backend/src/@app/iam', `${PUBLISH}/src/@app/iam`),
    fse.copy('backend/src/@bridges/iam', `${PUBLISH}/src/@bridges/iam`),
    fse.copy('backend/src/@bridges/providers/account-loader.bridge.ts', `${PUBLISH}/src/@bridges/providers/account-loader.bridge.ts`),
    fse.copy('backend/src/@bridges/providers/credential-verifier.bridge.ts', `${PUBLISH}/src/@bridges/providers/credential-verifier.bridge.ts`),
    fse.copy('backend/src/@bridges/providers/iam-bounded-context-seeder.bridge.ts', `${PUBLISH}/src/@bridges/providers/iam-bounded-context-seeder.bridge.ts`),
    fse.copy('backend/src/@bridges/providers/iam-permission-seeder.bridge.ts', `${PUBLISH}/src/@bridges/providers/iam-permission-seeder.bridge.ts`),
    // Optional artifacts — not every BC ships acceptance tests / postman collections.
    copyIfExists('backend/test/acceptance/iam', `${PUBLISH}/test/acceptance/iam`),
    copyIfExists('backend/postman/iam', `${PUBLISH}/postman/iam`),
  ]);
  console.log('✓ Copied iam files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyIam();
await copyToCLI(PUBLISH, CLI_DEST);
cleanPublish(PUBLISH);

console.log('\n🏁 Backend IAM package published successfully');
