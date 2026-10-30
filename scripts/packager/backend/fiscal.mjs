/**
 * Publish backend fiscal package to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/backend/fiscal.mjs
 *
 * Straight copy (no neutralization). The package requires `identity` and `common` (the field-schema
 * and DTO of `fiscal-tax` reference `common`), which its installer banner states. The adapter that
 * reads `common` geography for the fiscal catalog seeder lives in `@bridges/fiscal/` (HR-BRIDGES-003,
 * E3); the adapter for the portal's purchase-tax port ships with the portal, never here.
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
const CLI_DEST = 'packages/cli/src/templates/backend/packages/fiscal';

// ── Reusable functions ──────────────────────────────────────

async function copyFiscal() {
  await Promise.all([
    fse.copy('backend/src/@api/fiscal', `${PUBLISH}/src/@api/fiscal`),
    fse.copy('backend/src/@app/fiscal', `${PUBLISH}/src/@app/fiscal`),
    fse.copy('backend/src/@bridges/fiscal', `${PUBLISH}/src/@bridges/fiscal`),
    fse.copy(
      'backend/src/@bridges/providers/fiscal-geography-reader.bridge.ts',
      `${PUBLISH}/src/@bridges/providers/fiscal-geography-reader.bridge.ts`,
    ),
    // Optional artifacts — not every BC ships acceptance tests / postman collections.
    copyIfExists('backend/test/acceptance/fiscal', `${PUBLISH}/test/acceptance/fiscal`),
    copyIfExists('backend/postman/fiscal', `${PUBLISH}/postman/fiscal`),
  ]);
  console.log('✓ Copied fiscal files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyFiscal();
await copyToCLI(PUBLISH, CLI_DEST);
writeBusinessRulesSidecar({ boundedContext: 'fiscal' });
writeManualSidecar({ boundedContext: 'fiscal' });
cleanPublish(PUBLISH);

console.log('\n🏁 Backend fiscal package published successfully');
