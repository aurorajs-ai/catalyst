/**
 * Publish backend authorization-code package to aurora-catalyst-cli.
 *
 * Standalone ESM script — run with: node packager/backend/authorization-code.mjs
 */
import fse from 'fs-extra';
import { cleanPublish, cleanSourceDirectory, copyToCLI } from '../lib/index.mjs';

const PUBLISH = 'publish';
const CLI_DEST = '../aurora-catalyst-cli/src/templates/backend/packages/authorization-code';

// ── Reusable functions ──────────────────────────────────────

async function copyAuthorizationCode() {
  await Promise.all([
    fse.copy('backend/src/@api/authorization-code', `${PUBLISH}/src/@api/authorization-code`),
    fse.copy('backend/src/@app/authorization-code', `${PUBLISH}/src/@app/authorization-code`),
    fse.copy(
      'backend/test/acceptance/authorization-code',
      `${PUBLISH}/test/acceptance/authorization-code`,
    ),
    fse.copy('backend/postman/authorization-code', `${PUBLISH}/postman/authorization-code`),
  ]);
  console.log('✓ Copied authorization-code files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyAuthorizationCode();
await copyToCLI(PUBLISH, CLI_DEST);
cleanPublish(PUBLISH);

console.log('\n🏁 Authorization-code package published successfully');
