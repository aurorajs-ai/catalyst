import { ConfigService } from '@nestjs/config';

import { SAP_PULL_COMPLETED_RETENTION, SAP_PULL_FAILED_RETENTION } from './sap-queue.constants.js';
import { sapPullQueueOptions } from './sap-queue.module.js';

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
