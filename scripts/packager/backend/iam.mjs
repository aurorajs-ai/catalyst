/**
 * Publish backend IAM package to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/backend/iam.mjs
 */
import fse from 'fs-extra';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  listBoundedContexts,
  listDistributedBoundedContexts,
  prunePackageOfUndistributedBoundedContexts,
  readTsconfigAliases,
} from '../lib/bc-pruning.mjs';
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

/**
 * An adapter exists because its port's consumer exists. When that consumer's bounded context is not
 * distributed by the CLI, the adapter would import code nobody installs, so it stays out of the
 * package. Each file left out is logged. A consumer that ships in its own package carries its adapter
 * itself (HR-BRIDGES-003, E3), so the adapter is never an iam file to prune.
 */
function leaveOutAdaptersOfUndistributedBoundedContexts() {
  const boundedContexts = listBoundedContexts('backend/src/@app');
  const dropped = prunePackageOfUndistributedBoundedContexts({
    rootDir: PUBLISH,
    boundedContexts,
    distributed: listDistributedBoundedContexts({
      publishersDir: path.dirname(fileURLToPath(import.meta.url)),
      boundedContexts,
    }),
    aliases: readTsconfigAliases('backend/tsconfig.json'),
    compositionFiles: ['src/@api/iam/iam.module.ts'],
  });
  for (const file of dropped) console.log(`✓ Left out ${file}: it imports a bounded context the CLI does not distribute`);
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyIam();
leaveOutAdaptersOfUndistributedBoundedContexts();
await copyToCLI(PUBLISH, CLI_DEST);
writeBusinessRulesSidecar({ boundedContext: 'iam' });
writeManualSidecar({ boundedContext: 'iam' });
cleanPublish(PUBLISH);

console.log('\n🏁 Backend IAM package published successfully');
