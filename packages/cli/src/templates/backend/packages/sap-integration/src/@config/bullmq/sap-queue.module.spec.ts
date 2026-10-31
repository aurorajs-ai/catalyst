import { SapPullWorker, SapSyncWorker } from '@app/sap-integration/application/workers/index.js';
import { ConfigService } from '@nestjs/config';

import {
  SAP_PULL_COMPLETED_RETENTION,
  SAP_PULL_CONCURRENCY,
  SAP_PULL_FAILED_RETENTION,
  SAP_PULL_QUEUE,
  SAP_SYNC_COMPLETED_RETENTION,
  SAP_SYNC_CONCURRENCY,
  SAP_SYNC_FAILED_RETENTION,
  SAP_SYNC_QUEUE,
} from './sap-queue.constants.js';
import { sapPullQueueOptions, sapQueueDeclarations } from './sap-queue.module.js';

// `@nestjs/bullmq` neither exports its metadata keys nor its accessor (its package `exports` is
// "." only), so the keys are spelled as the installed version defines them.
const PROCESSOR_METADATA = 'bullmq:processor_metadata';
const WORKER_METADATA = 'bullmq:worker_metadata';

describe('sapQueueDeclarations', () => {
  it('declares sap-sync and sap-pull with the concurrency and retention constants', () => {
    expect(sapQueueDeclarations).toEqual([
      {
        name: SAP_SYNC_QUEUE,
        concurrency: SAP_SYNC_CONCURRENCY,
        retention: { completed: SAP_SYNC_COMPLETED_RETENTION, failed: SAP_SYNC_FAILED_RETENTION },
      },
      {
        name: SAP_PULL_QUEUE,
        concurrency: SAP_PULL_CONCURRENCY,
        retention: { completed: SAP_PULL_COMPLETED_RETENTION, failed: SAP_PULL_FAILED_RETENTION },
      },
    ]);
    expect(sapQueueDeclarations.map(({ name }) => name)).toEqual(['sap-sync', 'sap-pull']);
  });

  // Worker and indicator agree: the load indicator divides by the declared concurrency, so each
  // worker must run with the concurrency its queue declares.
  it.each([SapSyncWorker, SapPullWorker].map((worker) => [worker.name, worker] as const))(
    '%s runs with the declared concurrency of its queue',
    (_name, worker) => {
      const { name: queueName } = Reflect.getMetadata(PROCESSOR_METADATA, worker);
      const { concurrency } = Reflect.getMetadata(WORKER_METADATA, worker);
      const declared = sapQueueDeclarations.find(({ name }) => name === queueName);

      expect(declared, `declaration of "${queueName}"`).toBeDefined();
      expect(concurrency).toBe(declared?.concurrency);
    },
  );
});

const configWith = (env: Record<string, number>): ConfigService =>
  ({
    get: (key: string, fallback?: number) => env[key] ?? fallback,
  }) as unknown as ConfigService;

describe('sapPullQueueOptions', () => {
  it('reads attempts and the exponential backoff delay from the environment', () => {
    const { defaultJobOptions } = sapPullQueueOptions(
      configWith({ SAP_PULL_MAX_ATTEMPTS: 7, SAP_PULL_BACKOFF_MS: 1234 }),
    );

    expect(defaultJobOptions?.attempts).toBe(7);
    expect(defaultJobOptions?.backoff).toEqual({ type: 'exponential', delay: 1234 });
  });

  it('falls back to 3 attempts and a 60000 ms exponential backoff when the variables are absent', () => {
    const { defaultJobOptions } = sapPullQueueOptions(configWith({}));

    expect(defaultJobOptions?.attempts).toBe(3);
    expect(defaultJobOptions?.backoff).toEqual({ type: 'exponential', delay: 60000 });
  });

  it('applies the retention declared for the queue registry, equal to the sap-sync one', () => {
    const { defaultJobOptions } = sapPullQueueOptions(configWith({}));

    expect(defaultJobOptions?.removeOnComplete).toEqual(SAP_PULL_COMPLETED_RETENTION);
    expect(defaultJobOptions?.removeOnFail).toEqual(SAP_PULL_FAILED_RETENTION);
    expect(SAP_PULL_COMPLETED_RETENTION).toEqual({ count: 1000, age: 604800 });
    expect(SAP_PULL_FAILED_RETENTION).toEqual({ count: 5000, age: 2592000 });
  });
});
