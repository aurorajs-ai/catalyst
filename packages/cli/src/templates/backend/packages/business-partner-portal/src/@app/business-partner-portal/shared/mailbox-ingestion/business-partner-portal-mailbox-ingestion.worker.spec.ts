import { BusinessPartnerPortalMailboxIngestionWorker } from './business-partner-portal-mailbox-ingestion.worker.js';

describe('BusinessPartnerPortalMailboxIngestionWorker', () => {
  const ingestionService = { ingest: vi.fn() };
  let worker: BusinessPartnerPortalMailboxIngestionWorker;

  beforeEach(() => {
    vi.clearAllMocks();
    worker = new BusinessPartnerPortalMailboxIngestionWorker(ingestionService as never);
  });

  it('ingests the legal entity named by the job and returns the outcome', async () => {
    ingestionService.ingest.mockResolvedValue('COMPLETED');

    await expect(worker.process({ data: { legalEntityId: 'le-7' } } as never)).resolves.toBe(
      'COMPLETED',
    );

    expect(ingestionService.ingest).toHaveBeenCalledTimes(1);
    expect(ingestionService.ingest).toHaveBeenCalledWith('le-7');
  });

  it('lets a failure reach BullMQ, so the job of that legal entity — and only it — fails', async () => {
    ingestionService.ingest.mockRejectedValue(new Error('mailbox unreachable'));

    await expect(worker.process({ data: { legalEntityId: 'le-7' } } as never)).rejects.toThrow(
      'mailbox unreachable',
    );
  });
});
