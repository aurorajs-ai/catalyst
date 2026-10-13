/**
 * Publish frontend production-planning package to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/frontend/production-planning.mjs
 *
 * Straight copy (no neutralization): the screens import nothing from the other bounded contexts of
 * the reference app. `socket.io-client`, which the operator panel needs, ships with the scaffold.
 */
import fse from 'fs-extra';
import {
  cleanPublish,
  cleanSourceDirectory,
  copyToCLI,
  writeNavigationI18nFragment,
} from '../lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = 'packages/cli/src/templates/frontend/packages/production-planning';

// ── Reusable functions ──────────────────────────────────────

async function copyProductionPlanning() {
  await Promise.all([
    fse.copy(
      'frontend/src/app/domains/admin/apps/production-planning',
      `${PUBLISH}/src/app/domains/admin/apps/production-planning`,
    ),
    fse.copy('frontend/public/i18n/production-planning', `${PUBLISH}/public/i18n/production-planning`),
  ]);
  console.log('✓ Copied production-planning files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyProductionPlanning();
await copyToCLI(PUBLISH, CLI_DEST);
await writeNavigationI18nFragment({
  sourceDirs: ['frontend/src/app/domains/admin/apps/production-planning'],
  packageFolder: 'production-planning',
});
cleanPublish(PUBLISH);

console.log('\n🏁 Production Planning package published successfully');
