/**
 * Publish backend authorization-code package to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/backend/authorization-code.mjs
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
const CLI_DEST = 'packages/cli/src/templates/backend/packages/authorization-code';

// ── Reusable functions ──────────────────────────────────────

async function copyAuthorizationCode() {
  await Promise.all([
    fse.copy('backend/src/@api/authorization-code', `${PUBLISH}/src/@api/authorization-code`),
    // Optional artifacts — not every BC ships acceptance tests / postman collections.
    copyIfExists(
      'backend/test/acceptance/authorization-code',
      `${PUBLISH}/test/acceptance/authorization-code`,
    ),
    copyIfExists('backend/postman/authorization-code', `${PUBLISH}/postman/authorization-code`),
  ]);
  console.log('✓ Copied authorization-code files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyAuthorizationCode();
await copyToCLI(PUBLISH, CLI_DEST);
writeBusinessRulesSidecar({ boundedContext: 'authorization-code' });
writeManualSidecar({ boundedContext: 'authorization-code' });
cleanPublish(PUBLISH);

console.log('\n🏁 Authorization-code package published successfully');
