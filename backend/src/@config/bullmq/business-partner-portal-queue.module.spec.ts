import { ConfigService } from '@nestjs/config';

import {
  BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_COMPLETED_RETENTION,
  BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_FAILED_RETENTION,
} from './business-partner-portal-queue.constants.js';
import { businessPartnerPortalDocumentExtractionQueueOptions } from './business-partner-portal-queue.module.js';

const configWith = (env: Record<string, number>): ConfigService =>
  ({
    get: (key: string, fallback?: number) => env[key] ?? fallback,
  }) as unknown as ConfigService;

describe('businessPartnerPortalDocumentExtractionQueueOptions', () => {
  it('reads attempts and the exponential backoff delay from the environment', () => {
    const { defaultJobOptions } = businessPartnerPortalDocumentExtractionQueueOptions(
      configWith({
        BPP_DOCUMENT_EXTRACTION_MAX_ATTEMPTS: 7,
        BPP_DOCUMENT_EXTRACTION_BACKOFF_MS: 1234,
      }),
    );

    expect(defaultJobOptions?.attempts).toBe(7);
    expect(defaultJobOptions?.backoff).toEqual({ type: 'exponential', delay: 1234 });
  });

  it('falls back to 5 attempts and a 2000 ms delay when the variables are absent', () => {
    const { defaultJobOptions } = businessPartnerPortalDocumentExtractionQueueOptions(
      configWith({}),
    );

    expect(defaultJobOptions?.attempts).toBe(5);
    expect(defaultJobOptions?.backoff).toEqual({ type: 'exponential', delay: 2000 });
  });

  it('applies the retention declared for the queue registry', () => {
    const { defaultJobOptions } = businessPartnerPortalDocumentExtractionQueueOptions(
      configWith({}),
    );

    expect(defaultJobOptions?.removeOnComplete).toEqual(
      BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_COMPLETED_RETENTION,
    );
    expect(defaultJobOptions?.removeOnFail).toEqual(
      BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_FAILED_RETENTION,
    );
  });
});
