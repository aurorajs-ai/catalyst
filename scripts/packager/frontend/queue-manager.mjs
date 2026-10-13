/**
 * Publish frontend queue-manager package to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/frontend/queue-manager.mjs
 *
 * Straight copy (no neutralization): unlike the backend BC, the frontend
 * queue-manager has no SAP coupling — navigation/routes are queue-agnostic
 * (`queue/:name` is resolved at runtime from the backend) and there are no
 * cross-BC imports.
 */
import fse from 'fs-extra';
import {
  cleanPublish,
  cleanSourceDirectory,
  copyToCLI,
  writeNavigationI18nFragment,
} from '../lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = 'packages/cli/src/templates/frontend/packages/queue-manager';

// ── Reusable functions ──────────────────────────────────────

async function copyQueueManager() {
  await Promise.all([
    fse.copy(
      'frontend/src/app/domains/admin/apps/queue-manager',
      `${PUBLISH}/src/app/domains/admin/apps/queue-manager`,
    ),
    fse.copy('frontend/public/i18n/queue-manager', `${PUBLISH}/public/i18n/queue-manager`),
  ]);
  console.log('✓ Copied queue-manager files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyQueueManager();
await copyToCLI(PUBLISH, CLI_DEST);
await writeNavigationI18nFragment({
  sourceDirs: ['frontend/src/app/domains/admin/apps/queue-manager'],
  packageFolder: 'queue-manager',
});
cleanPublish(PUBLISH);

console.log('\n🏁 Queue-manager package published successfully');
