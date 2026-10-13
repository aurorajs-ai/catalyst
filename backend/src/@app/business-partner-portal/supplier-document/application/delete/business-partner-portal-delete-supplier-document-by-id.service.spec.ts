// BR-BPP-SUPPLIER-DOCUMENT-019: deleting a document removes the row FIRST and then its stored file,
// on the PRIVATE side (BR-BPP-SUPPLIER-DOCUMENT-004). A failed file delete is logged, never thrown;
// a document without a file never touches storage.
import { STORAGE_ACCOUNT_VISIBILITY } from '@bridges/storage-account/file-manager/index.js';
import { Logger } from '@nestjs/common';

import { BusinessPartnerPortalDeleteSupplierDocumentByIdService } from './business-partner-portal-delete-supplier-document-by-id.service.js';

describe('BusinessPartnerPortalDeleteSupplierDocumentByIdService', () => {
  const id = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } } as never;
  const storedFile = {
    id: 'file-1',
    filename: 'invoice.pdf',
    relativePathSegments: ['business-partner-portal', 'supplier-document', 'legal-entity', 'le-1'],
    containerName: undefined,
    visibility: STORAGE_ACCOUNT_VISIBILITY.PRIVATE,
  };

  const calls: string[] = [];
  const repository = { findById: vi.fn(), deleteById: vi.fn() };
  const fileManager = { deleteFile: vi.fn() };
  let service: BusinessPartnerPortalDeleteSupplierDocumentByIdService;

  beforeEach(() => {
    vi.restoreAllMocks();
    calls.length = 0;
    repository.findById.mockReset().mockResolvedValue({ id, file: storedFile });
    repository.deleteById.mockReset().mockImplementation(async () => {
      calls.push('row');
    });
    fileManager.deleteFile.mockReset().mockImplementation(async () => {
      calls.push('file');
    });
    service = new BusinessPartnerPortalDeleteSupplierDocumentByIdService(
      repository as never,
      fileManager as never,
    );
  });

  it('deletes the row first and then the stored file', async () => {
    await service.main(id, undefined, handlerMeta);

    expect(calls).toEqual(['row', 'file']);
  });

  it('passes the stored descriptor to deleteFile, targeting the private side', async () => {
    await service.main(id, undefined, handlerMeta);

    expect(fileManager.deleteFile).toHaveBeenCalledWith({
      filename: storedFile.filename,
      relativePathSegments: storedFile.relativePathSegments,
      containerName: storedFile.containerName,
      visibility: STORAGE_ACCOUNT_VISIBILITY.PRIVATE,
    });
  });

  it('keeps the document deleted and logs the failure when the file delete fails', async () => {
    const errorSpy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    fileManager.deleteFile.mockRejectedValue(new Error('storage down'));

    await expect(service.main(id, undefined, handlerMeta)).resolves.toBeUndefined();

    expect(repository.deleteById).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining(id));
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('storage down'));
  });

  it('does not touch storage when the row delete fails', async () => {
    repository.deleteById.mockRejectedValue(new Error('db down'));

    await expect(service.main(id, undefined, handlerMeta)).rejects.toThrow('db down');

    expect(fileManager.deleteFile).not.toHaveBeenCalled();
  });

  it('deletes a document without a file without any call to storage', async () => {
    repository.findById.mockResolvedValue({ id, file: null });

    await service.main(id, undefined, handlerMeta);

    expect(repository.deleteById).toHaveBeenCalledTimes(1);
    expect(fileManager.deleteFile).not.toHaveBeenCalled();
  });
});
