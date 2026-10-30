/**
 * Publish backend queue-manager package to packages/cli.
 *
 * Standalone ESM script — run with: node scripts/packager/backend/queue-manager.mjs
 *
 * Unlike the auth packages (iam / o-auth / hub), this BC cannot be copied verbatim:
 * the reference app wires its inspectable-queue registry to the SAP integration
 * (`@config/bullmq/sap-queue.constants`), a BC that is NOT shipped in the base
 * template. So after copying the tree we NEUTRALIZE the SAP coupling so the
 * published package compiles and boots standalone with zero queues registered:
 *
 *   1. Rewrite `@app/queue-manager/queue-registry.providers.ts` to an EMPTY
 *      registry (no `@config/bullmq` import; QUEUE_NAMES_TOKEN: [], retention: {},
 *      concurrency: {}).
 *   2. Drop `@app/queue-manager/domain/ports/queue-registry.spec.ts` — it asserts
 *      the registry contains 'sap-sync'; with an empty registry it guards little,
 *      and shipping a hand-maintained "neutral" copy would only add drift. The
 *      consuming app that registers real queues owns its own wiring test.
 *   3. Drop `@app/queue-manager/queue-worker-concurrency.spec.ts` — it imports the
 *      SAP and portal workers, which an app without those packages does not have.
 *
 * The BullMQ runtime deps (@nestjs/bullmq, bullmq, ioredis) are NOT this script's
 * concern: the CLI installer (src/generator/packages/installers/queue-manager.ts)
 * adds them when the package is selected.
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
const CLI_DEST = 'packages/cli/src/templates/backend/packages/queue-manager';

// `@app/queue-manager/queue-registry.providers.ts`, neutralized: SAP-free, empty
// registry. queue-manager owns the inspectable-queue registry but stays agnostic
// of which queues exist — the application contributes its own names/retention on
// top of this baseline.
const NEUTRAL_QUEUE_REGISTRY_PROVIDERS = `/**
 * QUEUE_REGISTRY_PROVIDERS — the canonical provider array that wires
 * QUEUE_NAMES_TOKEN, QUEUE_REGISTRY_AGGREGATOR_TOKEN (factory: deduped string[]),
 * QUEUE_RETENTION_TOKEN (Record<string, QueueRetentionPolicy>) and
 * QUEUE_CONCURRENCY_TOKEN (Record<string, number>: the concurrency each worker declares).
 *
 * The registry ships EMPTY: queue-manager is the inspectable-queue registry owner
 * but stays agnostic of which queues exist. The application (or a BC such as a SAP
 * integration) contributes its own queue names and retention policies on top of
 * this baseline, so the package compiles and boots standalone with zero queues.
 *
 * Lives at application level (@app/queue-manager/) rather than inside domain/ports/
 * so the domain layer stays framework-agnostic (no NestJS Provider import in
 * domain code).
 *
 * Both QueueManagerModule and any registry wiring spec import from here so a single
 * declaration keeps them structurally coupled.
 */
import { Provider } from '@nestjs/common';
import type { QueueRetentionPolicy } from './domain/ports/index.js';
import {
  QUEUE_CONCURRENCY_TOKEN,
  QUEUE_NAMES_TOKEN,
  QUEUE_REGISTRY_AGGREGATOR_TOKEN,
  QUEUE_RETENTION_TOKEN,
} from './domain/ports/index.js';

export const QUEUE_REGISTRY_PROVIDERS: Provider[] = [
  { provide: QUEUE_NAMES_TOKEN, useValue: [] as string[] },
  {
    provide: QUEUE_REGISTRY_AGGREGATOR_TOKEN,
    useFactory: (names: string[]) => [...new Set(names)],
    inject: [QUEUE_NAMES_TOKEN],
  },
  {
    provide: QUEUE_RETENTION_TOKEN,
    useValue: {} satisfies Record<string, QueueRetentionPolicy>,
  },
  {
    provide: QUEUE_CONCURRENCY_TOKEN,
    useValue: {} satisfies Record<string, number>,
  },
];
`;

// ── Reusable functions ──────────────────────────────────────

async function copyQueueManager() {
  await Promise.all([
    fse.copy('backend/src/@api/queue-manager', `${PUBLISH}/src/@api/queue-manager`),
    fse.copy('backend/src/@app/queue-manager', `${PUBLISH}/src/@app/queue-manager`),
    // The load sweep's own queue; the installer adds it to the @config/bullmq barrel.
    fse.copy(
      'backend/src/@config/bullmq/queue-manager-queue.constants.ts',
      `${PUBLISH}/src/@config/bullmq/queue-manager-queue.constants.ts`,
    ),
    // Optional artifacts — not every BC ships acceptance tests / postman collections.
    copyIfExists('backend/test/acceptance/queue-manager', `${PUBLISH}/test/acceptance/queue-manager`),
    copyIfExists('backend/postman/queue-manager', `${PUBLISH}/postman/queue-manager`),
  ]);
  console.log('✓ Copied queue-manager files');
}

async function neutralizeSapCoupling() {
  await fse.outputFile(
    `${PUBLISH}/src/@app/queue-manager/queue-registry.providers.ts`,
    NEUTRAL_QUEUE_REGISTRY_PROVIDERS,
  );
  console.log('✓ Neutralized queue-registry.providers.ts (empty SAP-free registry)');

  await fse.remove(`${PUBLISH}/src/@app/queue-manager/domain/ports/queue-registry.spec.ts`);
  console.log('✓ Dropped SAP-coupled queue-registry.spec.ts');

  await fse.remove(`${PUBLISH}/src/@app/queue-manager/queue-worker-concurrency.spec.ts`);
  console.log('✓ Dropped queue-worker-concurrency.spec.ts (imports the SAP and portal workers)');
}

// ── Execute pipeline ────────────────────────────────────────

cleanSourceDirectory();
await copyQueueManager();
await neutralizeSapCoupling();
await copyToCLI(PUBLISH, CLI_DEST);
writeBusinessRulesSidecar({ boundedContext: 'queue-manager' });
writeManualSidecar({ boundedContext: 'queue-manager' });
cleanPublish(PUBLISH);

console.log('\n🏁 Backend queue-manager package published successfully');
