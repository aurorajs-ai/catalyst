import { BusinessPartnerPortalSupplierDocumentStatusEnum } from '@api/graphql.js';

import {
  BusinessPartnerPortalSupplierDocumentEnqueueError,
  BusinessPartnerPortalSupplierDocumentReceptionService,
} from './business-partner-portal-supplier-document-reception.service.js';

describe('BusinessPartnerPortalSupplierDocumentReceptionService', () => {
  const payload = {
    id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
    status: BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
  } as never;
  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } } as never;

  const calls: string[] = [];
  const createService = { main: vi.fn() };
  const queue = { add: vi.fn() };
  let service: BusinessPartnerPortalSupplierDocumentReceptionService;

  beforeEach(() => {
    calls.length = 0;
    createService.main.mockImplementation(async () => {
      calls.push('create');
    });
    queue.add.mockImplementation(async () => {
      calls.push('enqueue');
    });
    service = new BusinessPartnerPortalSupplierDocumentReceptionService(
      createService as never,
      queue as never,
    );
  });

  it('persists the document first and then enqueues its extraction job with jobId = document id', async () => {
    await service.main(payload, handlerMeta);

    expect(createService.main).toHaveBeenCalledWith(payload, handlerMeta);
    expect(queue.add).toHaveBeenCalledWith(
      'extract',
      { documentId: 'f47ac10b-58cc-4372-a567-0e02b2c3d479' },
      { jobId: 'f47ac10b-58cc-4372-a567-0e02b2c3d479' },
    );
    expect(calls).toEqual(['create', 'enqueue']);
  });

  it('enqueues nothing when the document could not be persisted, and rethrows the original error', async () => {
    const failure = new Error('duplicate key');
    createService.main.mockRejectedValue(failure);

    await expect(service.main(payload, handlerMeta)).rejects.toBe(failure);
    expect(queue.add).not.toHaveBeenCalled();
  });

  it('surfaces a failed enqueue as a distinguishable error, since the document is already persisted', async () => {
    const failure = new Error('redis went away');
    queue.add.mockRejectedValue(failure);

    const error = await service.main(payload, handlerMeta).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(BusinessPartnerPortalSupplierDocumentEnqueueError);
    expect((error as Error).cause).toBe(failure);
  });

  it.each([
    ['without status (the PENDING_UPLOAD default)', undefined],
    ['PENDING_UPLOAD', BusinessPartnerPortalSupplierDocumentStatusEnum.PENDING_UPLOAD],
    ['VALIDATED', BusinessPartnerPortalSupplierDocumentStatusEnum.VALIDATED],
    ['REJECTED', BusinessPartnerPortalSupplierDocumentStatusEnum.REJECTED],
  ])('only creates, enqueuing nothing, a document created %s', async (_label, status) => {
    const created = { id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479', status } as never;

    await service.main(created, handlerMeta);

    expect(createService.main).toHaveBeenCalledWith(created, handlerMeta);
    expect(queue.add).not.toHaveBeenCalled();
  });
});
