/**
 * Publish backend common package to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/backend/common.mjs
 *
 * Straight copy (no neutralization). The package requires `identity`, which its installer banner
 * states. It ships no `@bridges/common`: the adapters that read its geography for other bounded
 * contexts live with those consumers (HR-BRIDGES-003, E3).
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
const CLI_DEST = 'packages/cli/src/templates/backend/packages/common';

// ── Reusable functions ──────────────────────────────────────

async function copyCommon() {
  await Promise.all([
    fse.copy('backend/src/@api/common', `${PUBLISH}/src/@api/common`),
    fse.copy('backend/src/@app/common', `${PUBLISH}/src/@app/common`),
    // Optional artifacts — not every BC ships acceptance tests / postman collections.
    copyIfExists('backend/test/acceptance/common', `${PUBLISH}/test/acceptance/common`),
    copyIfExists('backend/postman/common', `${PUBLISH}/postman/common`),
  ]);
  console.log('✓ Copied common files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyCommon();
await copyToCLI(PUBLISH, CLI_DEST);
writeBusinessRulesSidecar({ boundedContext: 'common' });
writeManualSidecar({ boundedContext: 'common' });
cleanPublish(PUBLISH);

console.log('\n🏁 Backend common package published successfully');
