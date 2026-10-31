/**
 * Publish backend dashboard package to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/backend/dashboard.mjs
 *
 * Straight copy (no neutralization). The package requires `identity`: its field schemas and the
 * current-account lookup import `@app/iam`. The dependency points from this package to `identity`,
 * never the reverse (HR-BRIDGES-003, E3). It ships the per-user layout storage only: the widgets are
 * registered by the installer of each package that publishes them.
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
const CLI_DEST = 'packages/cli/src/templates/backend/packages/dashboard';

// ── Reusable functions ──────────────────────────────────────

async function copyDashboard() {
  await Promise.all([
    fse.copy('backend/src/@api/dashboard', `${PUBLISH}/src/@api/dashboard`),
    fse.copy('backend/src/@app/dashboard', `${PUBLISH}/src/@app/dashboard`),
    // Optional artifacts — not every BC ships acceptance tests / postman collections.
    copyIfExists('backend/test/acceptance/dashboard', `${PUBLISH}/test/acceptance/dashboard`),
    copyIfExists('backend/postman/dashboard', `${PUBLISH}/postman/dashboard`),
  ]);
  console.log('✓ Copied dashboard files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyDashboard();
await copyToCLI(PUBLISH, CLI_DEST);
writeBusinessRulesSidecar({ boundedContext: 'dashboard' });
writeManualSidecar({ boundedContext: 'dashboard' });
cleanPublish(PUBLISH);

console.log('\n🏁 Backend dashboard package published successfully');
