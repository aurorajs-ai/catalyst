/**
 * Publish backend reporting package to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/backend/reporting.mjs
 *
 * Straight copy (no neutralization). The package requires `identity`: its report and favorite
 * aggregates relate to `iam` accounts. The dependency points from this package to `identity`,
 * never the reverse (HR-BRIDGES-003, E3). It owns the single `ReportEngineModule.forRoot()` and the
 * system-report loader; the engine itself (`@aurora/modules/report-engine`) ships with the
 * application scaffold, and each package that contributes a cube registers it with `forFeature`.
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
const CLI_DEST = 'packages/cli/src/templates/backend/packages/reporting';

// ── Reusable functions ──────────────────────────────────────

async function copyReporting() {
  await Promise.all([
    fse.copy('backend/src/@api/reporting', `${PUBLISH}/src/@api/reporting`),
    fse.copy('backend/src/@app/reporting', `${PUBLISH}/src/@app/reporting`),
    // Optional artifacts — not every BC ships acceptance tests / postman collections.
    copyIfExists('backend/test/acceptance/reporting', `${PUBLISH}/test/acceptance/reporting`),
    copyIfExists('backend/postman/reporting', `${PUBLISH}/postman/reporting`),
  ]);
  console.log('✓ Copied reporting files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyReporting();
await copyToCLI(PUBLISH, CLI_DEST);
writeBusinessRulesSidecar({ boundedContext: 'reporting' });
writeManualSidecar({ boundedContext: 'reporting' });
cleanPublish(PUBLISH);

console.log('\n🏁 Backend reporting package published successfully');
