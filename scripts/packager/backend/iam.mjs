/**
 * Publish backend IAM package to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/backend/iam.mjs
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
const CLI_DEST = 'packages/cli/src/templates/backend/packages/iam';

// ── Reusable functions ──────────────────────────────────────

async function copyIam() {
  await Promise.all([
    fse.copy('backend/src/@api/iam', `${PUBLISH}/src/@api/iam`),
    fse.copy('backend/src/@app/iam', `${PUBLISH}/src/@app/iam`),
    fse.copy('backend/src/@bridges/iam', `${PUBLISH}/src/@bridges/iam`),
    fse.copy('backend/src/@bridges/providers/account-loader.bridge.ts', `${PUBLISH}/src/@bridges/providers/account-loader.bridge.ts`),
    fse.copy('backend/src/@bridges/providers/credential-verifier.bridge.ts', `${PUBLISH}/src/@bridges/providers/credential-verifier.bridge.ts`),
    // Mailer assets password recovery needs: nestjs-i18n boots from src/i18n and the mailer renders
    // MJML from src/assets/email/templates; the application scaffold excludes both folders.
    fse.copy('backend/src/i18n/en/iam.json', `${PUBLISH}/src/i18n/en/iam.json`),
    fse.copy('backend/src/i18n/es/iam.json', `${PUBLISH}/src/i18n/es/iam.json`),
    fse.copy('backend/src/assets/email/templates/base-layout.mjml', `${PUBLISH}/src/assets/email/templates/base-layout.mjml`),
    fse.copy('backend/src/assets/email/templates/forgot-password.mjml', `${PUBLISH}/src/assets/email/templates/forgot-password.mjml`),
    // Optional artifacts — not every BC ships acceptance tests / postman collections.
    copyIfExists('backend/test/acceptance/iam', `${PUBLISH}/test/acceptance/iam`),
    copyIfExists('backend/postman/iam', `${PUBLISH}/postman/iam`),
  ]);
  console.log('✓ Copied iam files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyIam();
await copyToCLI(PUBLISH, CLI_DEST);
writeBusinessRulesSidecar({ boundedContext: 'iam' });
writeManualSidecar({ boundedContext: 'iam' });
cleanPublish(PUBLISH);

console.log('\n🏁 Backend IAM package published successfully');
