/**
 * Publish frontend reporting package to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/frontend/reporting.mjs
 *
 * Straight copy (no neutralization): the screens import nothing from the other bounded contexts of
 * the reference app; the report viewer component (`ReportViewerComponent`) lives in
 * `apps/reporting/report-viewer/` and ships with this package — only its helper types and filters
 * live in `@aurora/modules/report-viewer`.
 */
import fse from 'fs-extra';
import {
  cleanPublish,
  cleanSourceDirectory,
  copyToCLI,
  writeNavigationI18nFragment,
} from '../lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = 'packages/cli/src/templates/frontend/packages/reporting';

// ── Reusable functions ──────────────────────────────────────

async function copyReporting() {
  await Promise.all([
    fse.copy(
      'frontend/src/app/domains/admin/apps/reporting',
      `${PUBLISH}/src/app/domains/admin/apps/reporting`,
    ),
    fse.copy('frontend/public/i18n/reporting', `${PUBLISH}/public/i18n/reporting`),
  ]);
  console.log('✓ Copied reporting files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyReporting();
await copyToCLI(PUBLISH, CLI_DEST);
await writeNavigationI18nFragment({
  sourceDirs: ['frontend/src/app/domains/admin/apps/reporting'],
  packageFolder: 'reporting',
});
cleanPublish(PUBLISH);

console.log('\n🏁 Reporting package published successfully');
