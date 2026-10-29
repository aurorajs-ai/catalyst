/**
 * Publish backend production-planning package to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/backend/production-planning.mjs
 *
 * Straight copy (no neutralization). The package requires `identity` (`iam` accounts, the `tools`
 * key-value store), which its installer banner states; the dependency points from this package to
 * `identity`, never the reverse (HR-BRIDGES-003, E3), so the operator-account adapter that reads
 * `iam` ships here, in `@bridges/production-planning/`. The SQL the order codes depend on travels
 * with the package: the `tools` boot loaders register it, the app owner activates and runs it.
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
const CLI_DEST = 'packages/cli/src/templates/backend/packages/production-planning';

// ── Reusable functions ──────────────────────────────────────

async function copyProductionPlanning() {
  await Promise.all([
    fse.copy('backend/src/@api/production-planning', `${PUBLISH}/src/@api/production-planning`),
    fse.copy('backend/src/@app/production-planning', `${PUBLISH}/src/@app/production-planning`),
    fse.copy('backend/src/@bridges/production-planning', `${PUBLISH}/src/@bridges/production-planning`),
    fse.copy(
      'backend/src/@bridges/providers/production-planning-operator-account-reader.bridge.ts',
      `${PUBLISH}/src/@bridges/providers/production-planning-operator-account-reader.bridge.ts`,
    ),
    // The sequence behind the YYYY/NNNN order code, and the triggers that read it.
    fse.copy(
      'backend/src/database/migrations/0003_create_production_order_header_code_sequence.sql',
      `${PUBLISH}/src/database/migrations/0003_create_production_order_header_code_sequence.sql`,
    ),
    copyDirectoriesStartingWith(
      'backend/src/database/procedures',
      `${PUBLISH}/src/database/procedures`,
      'production_planning_',
    ),
    // Optional artifacts — not every BC ships acceptance tests / postman collections.
    copyIfExists('backend/test/acceptance/production-planning', `${PUBLISH}/test/acceptance/production-planning`),
    copyIfExists('backend/postman/production-planning', `${PUBLISH}/postman/production-planning`),
  ]);
  console.log('✓ Copied production-planning files');
}

/** Copy the subdirectories of `from` whose name starts with `prefix`: the procedures are one folder each. */
async function copyDirectoriesStartingWith(from, to, prefix) {
  const entries = await fse.readdir(from, { withFileTypes: true });
  await Promise.all(
    entries
      .filter((entry) => entry.isDirectory() && entry.name.startsWith(prefix))
      .map((entry) => fse.copy(`${from}/${entry.name}`, `${to}/${entry.name}`)),
  );
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyProductionPlanning();
await copyToCLI(PUBLISH, CLI_DEST);
writeBusinessRulesSidecar({ boundedContext: 'production-planning' });
writeManualSidecar({ boundedContext: 'production-planning' });
cleanPublish(PUBLISH);

console.log('\n🏁 Backend production-planning package published successfully');
