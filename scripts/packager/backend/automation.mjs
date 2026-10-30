/**
 * Publish backend automation package to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/backend/automation.mjs
 *
 * Straight copy (no neutralization). The package requires `identity`: its field-schemas and DTOs
 * for history, transition and transition-role reference `iam`, which its installer banner states.
 * `AutomationModule` registers and exports the adapters of its five ports, so the package ships the
 * ports, the adapters and the five bridge files, and wires them in `BridgesModule` from its installer.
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
const CLI_DEST = 'packages/cli/src/templates/backend/packages/automation';

const BRIDGES = [
  'automation-rules-engine-evaluator',
  'automation-rules-engine-registrar',
  'automation-state-machine-reader',
  'automation-state-machine-registrar',
  'automation-state-machine-transitioner',
];

// ── Reusable functions ──────────────────────────────────────

async function copyAutomation() {
  await Promise.all([
    fse.copy('backend/src/@api/automation', `${PUBLISH}/src/@api/automation`),
    fse.copy('backend/src/@app/automation', `${PUBLISH}/src/@app/automation`),
    fse.copy('backend/src/@bridges/automation', `${PUBLISH}/src/@bridges/automation`),
    ...BRIDGES.map((bridge) =>
      fse.copy(
        `backend/src/@bridges/providers/${bridge}.bridge.ts`,
        `${PUBLISH}/src/@bridges/providers/${bridge}.bridge.ts`,
      ),
    ),
    // nestjs-i18n boots from src/i18n and the code emits `automation.error.*` keys; the application
    // scaffold excludes that folder.
    fse.copy('backend/src/i18n/en/automation.json', `${PUBLISH}/src/i18n/en/automation.json`),
    fse.copy('backend/src/i18n/es/automation.json', `${PUBLISH}/src/i18n/es/automation.json`),
    // Optional artifacts — not every BC ships acceptance tests / postman collections.
    copyIfExists('backend/test/acceptance/automation', `${PUBLISH}/test/acceptance/automation`),
    copyIfExists('backend/postman/automation', `${PUBLISH}/postman/automation`),
  ]);
  console.log('✓ Copied automation files');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyAutomation();
await copyToCLI(PUBLISH, CLI_DEST);
writeBusinessRulesSidecar({ boundedContext: 'automation' });
writeManualSidecar({ boundedContext: 'automation' });
cleanPublish(PUBLISH);

console.log('\n🏁 Backend automation package published successfully');
