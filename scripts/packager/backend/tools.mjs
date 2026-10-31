/**
 * Publish backend tools package to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/backend/tools.mjs
 *
 * Straight copy (no neutralization). The standalone package requires `identity` (the assistant
 * usage policy references `iam` roles), so it does not install on an application without it.
 * The eight `tools-*.bridge.ts` files are the composition-root bindings its installer wires into
 * `bridges.module.ts`.
 * `@config/tools-assistant` ships with it, never with the application.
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
const CLI_DEST = 'packages/cli/src/templates/backend/packages/tools';

// ── Reusable functions ──────────────────────────────────────

async function copyTools() {
  await Promise.all([
    fse.copy('backend/src/@api/tools', `${PUBLISH}/src/@api/tools`),
    fse.copy('backend/src/@app/tools', `${PUBLISH}/src/@app/tools`),
    fse.copy('backend/src/@bridges/tools', `${PUBLISH}/src/@bridges/tools`),
    // The assistant model composition point `ToolsModule` spreads: the application does not carry
    // it, so it travels with the package (like `@config/storage-account` with its module).
    fse.copy('backend/src/@config/tools-assistant', `${PUBLISH}/src/@config/tools-assistant`),
    fse.copy('backend/src/@bridges/providers/tools-key-value-config.bridge.ts', `${PUBLISH}/src/@bridges/providers/tools-key-value-config.bridge.ts`),
    fse.copy('backend/src/@bridges/providers/tools-key-value-seeder.bridge.ts', `${PUBLISH}/src/@bridges/providers/tools-key-value-seeder.bridge.ts`),
    fse.copy('backend/src/@bridges/providers/tools-custom-field-definition-reader.bridge.ts', `${PUBLISH}/src/@bridges/providers/tools-custom-field-definition-reader.bridge.ts`),
    fse.copy('backend/src/@bridges/providers/tools-custom-field-entity-registrar.bridge.ts', `${PUBLISH}/src/@bridges/providers/tools-custom-field-entity-registrar.bridge.ts`),
    fse.copy('backend/src/@bridges/providers/tools-custom-field-seeder.bridge.ts', `${PUBLISH}/src/@bridges/providers/tools-custom-field-seeder.bridge.ts`),
    fse.copy('backend/src/@bridges/providers/tools-custom-field-value-store.bridge.ts', `${PUBLISH}/src/@bridges/providers/tools-custom-field-value-store.bridge.ts`),
    fse.copy('backend/src/@bridges/providers/tools-mailbox-inbound.bridge.ts', `${PUBLISH}/src/@bridges/providers/tools-mailbox-inbound.bridge.ts`),
    fse.copy('backend/src/@bridges/providers/tools-mailbox-sender.bridge.ts', `${PUBLISH}/src/@bridges/providers/tools-mailbox-sender.bridge.ts`),
    // Optional artifacts — not every BC ships acceptance tests / postman collections.
    copyIfExists('backend/test/acceptance/tools', `${PUBLISH}/test/acceptance/tools`),
    copyIfExists('backend/postman/tools', `${PUBLISH}/postman/tools`),
  ]);
  console.log('✓ Copied tools files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyTools();
await copyToCLI(PUBLISH, CLI_DEST);
writeBusinessRulesSidecar({ boundedContext: 'tools' });
writeManualSidecar({ boundedContext: 'tools' });
cleanPublish(PUBLISH);

console.log('\n🏁 Backend tools package published successfully');
