import { RequestContext, RequestContextEnvelopeMissingError } from '@aurorajs.dev/core-back';
import { BusinessPartnerPortalMailboxIngestionWorker } from './business-partner-portal-mailbox-ingestion.worker.js';

const JOB_ENVELOPE = {
  correlationId: 'corr-job',
  actor: { kind: 'account', id: 'account-job' },
  impersonatedBy: null,
  tenants: ['tenant-job'],
} as const;

describe('BusinessPartnerPortalMailboxIngestionWorker', () => {
  const ingestionService = { ingest: vi.fn() };
  let worker: BusinessPartnerPortalMailboxIngestionWorker;

  beforeEach(() => {
    vi.clearAllMocks();
    worker = new BusinessPartnerPortalMailboxIngestionWorker(ingestionService as never);
  });

  it('ingests the legal entity named by the job and returns the outcome', async () => {
    ingestionService.ingest.mockResolvedValue('COMPLETED');

    await expect(
      worker.process({ data: { legalEntityId: 'le-7', __requestContext: JOB_ENVELOPE } } as never),
    ).resolves.toBe('COMPLETED');

    expect(ingestionService.ingest).toHaveBeenCalledTimes(1);
    expect(ingestionService.ingest).toHaveBeenCalledWith('le-7');
  });

  it('lets a failure reach BullMQ, so the job of that legal entity — and only it — fails', async () => {
    ingestionService.ingest.mockRejectedValue(new Error('mailbox unreachable'));

    await expect(
      worker.process({ data: { legalEntityId: 'le-7', __requestContext: JOB_ENVELOPE } } as never),
    ).rejects.toThrow('mailbox unreachable');
  });

  describe('request context', () => {
    it('runs the ingestion inside the context of the job envelope', async () => {
      const observed: unknown[] = [];
      ingestionService.ingest.mockImplementation(async () => {
        observed.push({
          correlationId: RequestContext.correlationId,
          actor: RequestContext.actor,
          tenants: [...RequestContext.tenants],
        });
        return 'COMPLETED';
      });

      await worker.process({
        data: { legalEntityId: 'le-7', __requestContext: JOB_ENVELOPE },
      } as never);

      expect(observed).toEqual([
        {
          correlationId: 'corr-job',
          actor: { kind: 'account', id: 'account-job' },
          tenants: ['tenant-job'],
        },
      ]);
    });

    it('rejects a job without envelope and never calls the ingestion', async () => {
      await expect(worker.process({ data: { legalEntityId: 'le-7' } } as never)).rejects.toThrow(
        RequestContextEnvelopeMissingError,
      );

      expect(ingestionService.ingest).not.toHaveBeenCalled();
    });
  });
});
