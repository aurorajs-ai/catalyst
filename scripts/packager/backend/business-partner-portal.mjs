/**
 * Publish backend business-partner-portal package to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/backend/business-partner-portal.mjs
 *
 * Straight copy (no neutralization). The package requires `identity`, `queue-manager`, `common`,
 * `storage-account`, `automation`, `fiscal` and `sap-integration`, which its installer banner states.
 * It carries the three adapters relocated from `common`, `fiscal` and `sap-integration` (they live in
 * `@bridges/business-partner-portal/`, HR-BRIDGES-003, E3), and the two IAM provisioning bridge files:
 * `IamModule` already registers and exports the adapters behind them.
 *
 * Never shipped: `iag7` (`@app/iag7`, `@bridges/iag7`) is an installation-only context, so no
 * publisher copies it, and the spec that proves the composition point never loads it
 * (`*.providers.iag7-isolation.spec.ts`) stays in the reference app. The reference
 * `@config/bullmq/index.ts` never ships either: the installer extends the consumer's barrel.
 */
import fse from 'fs-extra';
import {
  cleanPublish,
  cleanSourceDirectory,
  copyDirectoriesStartingWith,
  copyIfExists,
  copyToCLI,
  writeBusinessRulesSidecar,
  writeManualSidecar,
} from '../lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = 'packages/cli/src/templates/backend/packages/business-partner-portal';

const BRIDGES = [
  'business-partner-portal-country-reader',
  'business-partner-portal-purchase-tax-reader',
  'business-partner-portal-sap-pull-queue',
  'iam-account-provisioner',
  'iam-tenant-writer',
];

const QUEUE_CONFIG_FILES = ['constants', 'module', 'module.spec'];

const I18N_LANGS = ['en', 'es'];

// ── Reusable functions ──────────────────────────────────────

async function copyBusinessPartnerPortal() {
  await Promise.all([
    fse.copy(
      'backend/src/@api/business-partner-portal',
      `${PUBLISH}/src/@api/business-partner-portal`,
    ),
    fse.copy(
      'backend/src/@app/business-partner-portal',
      `${PUBLISH}/src/@app/business-partner-portal`,
    ),
    fse.copy(
      'backend/src/@bridges/business-partner-portal',
      `${PUBLISH}/src/@bridges/business-partner-portal`,
    ),
    ...BRIDGES.map((bridge) =>
      fse.copy(
        `backend/src/@bridges/providers/${bridge}.bridge.ts`,
        `${PUBLISH}/src/@bridges/providers/${bridge}.bridge.ts`,
      ),
    ),
    fse.copy(
      'backend/src/@config/business-partner-portal',
      `${PUBLISH}/src/@config/business-partner-portal`,
      { filter: (source) => !source.endsWith('.iag7-isolation.spec.ts') },
    ),
    ...QUEUE_CONFIG_FILES.map((file) =>
      fse.copy(
        `backend/src/@config/bullmq/business-partner-portal-queue.${file}.ts`,
        `${PUBLISH}/src/@config/bullmq/business-partner-portal-queue.${file}.ts`,
      ),
    ),
    // nestjs-i18n boots from src/i18n and the mailer renders MJML from src/assets/email/templates;
    // the application scaffold excludes both folders.
    ...I18N_LANGS.map((lang) =>
      fse.copy(
        `backend/src/i18n/${lang}/businessPartnerPortal.json`,
        `${PUBLISH}/src/i18n/${lang}/businessPartnerPortal.json`,
      ),
    ),
    fse.copy(
      'backend/src/assets/email/templates/business-partner-portal-notice.mjml',
      `${PUBLISH}/src/assets/email/templates/business-partner-portal-notice.mjml`,
    ),
    // The sequence behind the invoice number, and the trigger that reads it.
    fse.copy(
      'backend/src/database/migrations/0005_create_purchase_invoice_header_invoice_number_sequence.sql',
      `${PUBLISH}/src/database/migrations/0005_create_purchase_invoice_header_invoice_number_sequence.sql`,
    ),
    copyDirectoriesStartingWith(
      'backend/src/database/procedures',
      `${PUBLISH}/src/database/procedures`,
      'business_partner_portal_',
    ),
    // Optional artifacts — not every BC ships acceptance tests / postman collections.
    copyIfExists(
      'backend/test/acceptance/business-partner-portal',
      `${PUBLISH}/test/acceptance/business-partner-portal`,
    ),
    copyIfExists('backend/postman/business-partner-portal', `${PUBLISH}/postman/business-partner-portal`),
  ]);
  console.log('✓ Copied business-partner-portal files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyBusinessPartnerPortal();
await copyToCLI(PUBLISH, CLI_DEST);
writeBusinessRulesSidecar({ boundedContext: 'business-partner-portal' });
writeManualSidecar({ boundedContext: 'business-partner-portal' });
cleanPublish(PUBLISH);

console.log('\n🏁 Backend business-partner-portal package published successfully');
