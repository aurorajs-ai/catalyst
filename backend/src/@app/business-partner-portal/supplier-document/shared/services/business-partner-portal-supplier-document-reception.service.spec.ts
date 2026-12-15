import { BusinessPartnerPortalSupplierDocumentStatusEnum } from '@api/graphql.js';
import { RequestContext, RequestContextNotOpenError } from '@aurorajs.dev/core-back';

import { Logger } from '@nestjs/common';

import { BusinessPartnerPortalSupplierDocumentReceptionService } from './business-partner-portal-supplier-document-reception.service.js';

const inContext = <T>(fn: () => T): T =>
  RequestContext.run(
    {
      correlationId: 'corr-producer',
      actor: { kind: 'account', id: 'account-producer' },
      impersonatedBy: null,
      tenants: ['tenant-producer'],
    },
    fn,
  );

describe('BusinessPartnerPortalSupplierDocumentReceptionService', () => {
  const payload = {
    id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
    status: BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
  } as never;
  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } } as never;

  const calls: string[] = [];
  const createService = { main: vi.fn() };
  const deleteService = { main: vi.fn() };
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
    deleteService.main.mockImplementation(async () => {
      calls.push('delete');
    });
    service = new BusinessPartnerPortalSupplierDocumentReceptionService(
      createService as never,
      deleteService as never,
      queue as never,
    );
  });

  it('persists the document first and then enqueues its extraction job with jobId = document id', async () => {
    await inContext(() => service.main(payload, handlerMeta));

    expect(createService.main).toHaveBeenCalledWith(payload, handlerMeta);
    expect(queue.add).toHaveBeenCalledWith(
      'extract',
      { documentId: 'f47ac10b-58cc-4372-a567-0e02b2c3d479', __requestContext: expect.any(Object) },
      { jobId: 'f47ac10b-58cc-4372-a567-0e02b2c3d479' },
    );
    expect(calls).toEqual(['create', 'enqueue']);
  });

  it('enqueues nothing when the document could not be persisted, and rethrows the original error', async () => {
    const failure = new Error('duplicate key');
    createService.main.mockRejectedValue(failure);

    await expect(inContext(() => service.main(payload, handlerMeta))).rejects.toBe(failure);
    expect(queue.add).not.toHaveBeenCalled();
  });

  it('deletes the just-created document and rethrows the original error when the enqueue fails', async () => {
    const failure = new Error('redis went away');
    queue.add.mockRejectedValue(failure);

    await expect(inContext(() => service.main(payload, handlerMeta))).rejects.toBe(failure);

    expect(deleteService.main).toHaveBeenCalledWith(
      'f47ac10b-58cc-4372-a567-0e02b2c3d479',
      undefined,
      handlerMeta,
    );
    expect(calls).toEqual(['create', 'delete']);
  });

  it('still throws the original enqueue error, and logs both, when the compensating delete fails', async () => {
    const enqueueFailure = new Error('redis went away');
    const deleteFailure = new Error('db went away');
    queue.add.mockRejectedValue(enqueueFailure);
    deleteService.main.mockRejectedValue(deleteFailure);
    const logError = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    await expect(inContext(() => service.main(payload, handlerMeta))).rejects.toBe(enqueueFailure);

    const logged = logError.mock.calls.flat().join(' ');
    expect(logged).toContain('f47ac10b-58cc-4372-a567-0e02b2c3d479');
    expect(logged).toContain('redis went away');
    expect(logged).toContain('db went away');
  });

  it('deletes nothing when the enqueue succeeds', async () => {
    await inContext(() => service.main(payload, handlerMeta));

    expect(deleteService.main).not.toHaveBeenCalled();
  });

  it('deletes nothing when the creation fails', async () => {
    createService.main.mockRejectedValue(new Error('duplicate key'));

    await expect(inContext(() => service.main(payload, handlerMeta))).rejects.toThrow(
      'duplicate key',
    );
    expect(deleteService.main).not.toHaveBeenCalled();
  });

  it.each([
    ['without status (the PENDING_UPLOAD default)', undefined],
    ['PENDING_UPLOAD', BusinessPartnerPortalSupplierDocumentStatusEnum.PENDING_UPLOAD],
    ['VALIDATED', BusinessPartnerPortalSupplierDocumentStatusEnum.VALIDATED],
    ['REJECTED', BusinessPartnerPortalSupplierDocumentStatusEnum.REJECTED],
  ])('only creates, enqueuing nothing, a document created %s', async (_label, status) => {
    const created = { id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479', status } as never;

    await inContext(() => service.main(created, handlerMeta));

    expect(createService.main).toHaveBeenCalledWith(created, handlerMeta);
    expect(queue.add).not.toHaveBeenCalled();
    expect(deleteService.main).not.toHaveBeenCalled();
  });

  describe('request context envelope', () => {
    it('carries the producer context in the extraction job data under __requestContext', async () => {
      await inContext(() => service.main(payload, handlerMeta));

      expect(queue.add.mock.calls[0]![1]).toMatchObject({
        documentId: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
        __requestContext: {
          correlationId: 'corr-producer',
          actor: { kind: 'account', id: 'account-producer' },
          impersonatedBy: null,
          tenants: ['tenant-producer'],
        },
      });
    });

    it('outside a context the enqueue fails, no job is added and the document is compensated away', async () => {
      await expect(service.main(payload, handlerMeta)).rejects.toThrow(RequestContextNotOpenError);

      expect(queue.add).not.toHaveBeenCalled();
      expect(calls).toEqual(['create', 'delete']);
    });
  });
});
