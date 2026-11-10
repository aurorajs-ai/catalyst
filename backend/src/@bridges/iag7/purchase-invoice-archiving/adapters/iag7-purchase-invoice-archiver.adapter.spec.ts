import { Readable } from 'node:stream';

import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/index.js';
import {
  BusinessPartnerPortalPurchaseInvoiceArchiveError,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_ERROR_CODE as CODE,
  type BusinessPartnerPortalPurchaseInvoiceArchivePayload,
} from '@bridges/business-partner-portal/purchase-invoice-archiving/index.js';
import {
  FILE_STORAGE_ERROR_CODE,
  FileStorageError,
  TOOLS_FILE_STORAGE_WRITER,
  type FileStorageErrorCode,
} from '@bridges/tools/file-storage/index.js';
import { Test } from '@nestjs/testing';
import { Iag7PurchaseInvoiceArchiverAdapter } from './iag7-purchase-invoice-archiver.adapter.js';

const FILE_STORAGE_ID = 'fs-1';

describe('Iag7PurchaseInvoiceArchiverAdapter', () => {
  const findLegalEntity = { main: vi.fn() };
  const writer = { write: vi.fn(), testConnection: vi.fn() };
  let adapter: Iag7PurchaseInvoiceArchiverAdapter;

  const payload = (
    overrides: Partial<BusinessPartnerPortalPurchaseInvoiceArchivePayload> = {},
  ): BusinessPartnerPortalPurchaseInvoiceArchivePayload => ({
    invoiceId: 'inv-1',
    invoiceDate: '2026-10-15',
    supplierInvoiceNumber: 'F-1',
    supplierExternalId: 'S-100',
    legalEntityId: 'le-1',
    legalEntityExternalId: '1000',
    paymentMethodCode: 'TRANSFER',
    file: {
      content: Buffer.from('%PDF-1.7'),
      originFilename: 'F-1.pdf',
      extension: 'pdf',
      mimetype: 'application/pdf',
    },
    ...overrides,
  });

  const portFailureOf = async (action: () => Promise<unknown>) => {
    const thrown = await action().catch((error: unknown) => error);
    expect(thrown).toBeInstanceOf(BusinessPartnerPortalPurchaseInvoiceArchiveError);
    return thrown as BusinessPartnerPortalPurchaseInvoiceArchiveError;
  };

  const readAll = async (stream: Readable): Promise<Buffer> => {
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(Buffer.from(chunk as Buffer));
    return Buffer.concat(chunks);
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    findLegalEntity.main.mockResolvedValue({
      id: 'le-1',
      tin: 'B12345678',
      archiveFileStorageId: FILE_STORAGE_ID,
    });
    writer.write.mockImplementation((_id: string, request: { path: string }) =>
      Promise.resolve({ path: request.path }),
    );
    writer.testConnection.mockResolvedValue({ success: true });

    const moduleRef = await Test.createTestingModule({
      providers: [
        Iag7PurchaseInvoiceArchiverAdapter,
        { provide: BusinessPartnerPortalFindLegalEntityByIdService, useValue: findLegalEntity },
        { provide: TOOLS_FILE_STORAGE_WRITER, useValue: writer },
      ],
    }).compile();

    adapter = moduleRef.get(Iag7PurchaseInvoiceArchiverAdapter);
  });

  it('declares the archive enabled', () => {
    expect(adapter.isEnabled).toBe(true);
  });

  describe('archive', () => {
    it('reads the file storage id of the legal entity of the invoice', async () => {
      await adapter.archive(payload());

      expect(findLegalEntity.main).toHaveBeenCalledWith('le-1');
    });

    it('writes to that file storage, with overwrite, at the relative path the IAG7 rules produce', async () => {
      await adapter.archive(payload());

      expect(writer.write).toHaveBeenCalledTimes(1);
      const [id, request] = writer.write.mock.calls[0] as [
        string,
        { path: string; onConflict: string },
      ];
      expect(id).toBe(FILE_STORAGE_ID);
      expect(request.path).toBe('B12345678/2026/10/S-100/1000/TRANSFER/F-1_inv-1.pdf');
      expect(request.onConflict).toBe('overwrite');
    });

    it('streams the bytes of the document', async () => {
      let received: Buffer | undefined;
      writer.write.mockImplementation(
        async (_id: string, request: { content: Readable; path: string }) => {
          received = await readAll(request.content);
          return { path: request.path };
        },
      );

      await adapter.archive(
        payload({ file: { ...payload().file, content: Buffer.from('BYTES') } }),
      );

      expect(received?.toString()).toBe('BYTES');
    });

    it('acknowledges the provider reference when there is one, otherwise the path', async () => {
      writer.write.mockResolvedValueOnce({
        path: 'B12345678/2026/10/S-100/1000/TRANSFER/F-1_inv-1.pdf',
        providerRef: '/base/B12345678/2026/10/S-100/1000/TRANSFER/F-1_inv-1.pdf',
      });

      await expect(adapter.archive(payload())).resolves.toEqual({
        remotePath: '/base/B12345678/2026/10/S-100/1000/TRANSFER/F-1_inv-1.pdf',
      });
      await expect(adapter.archive(payload())).resolves.toEqual({
        remotePath: 'B12345678/2026/10/S-100/1000/TRANSFER/F-1_inv-1.pdf',
      });
    });

    it('leaves the payment method level out when the invoice has none, and names the file after the id alone without a number', async () => {
      await adapter.archive(payload({ paymentMethodCode: null, supplierInvoiceNumber: null }));

      expect((writer.write.mock.calls[0] as [string, { path: string }])[1].path).toBe(
        'B12345678/2026/10/S-100/1000/inv-1.pdf',
      );
    });

    it('puts the file under a first folder named after the TIN of the legal entity', async () => {
      findLegalEntity.main.mockResolvedValue({
        id: 'le-1',
        tin: 'A87654321',
        archiveFileStorageId: FILE_STORAGE_ID,
      });

      await adapter.archive(payload());

      expect(findLegalEntity.main).toHaveBeenCalledWith('le-1');
      expect((writer.write.mock.calls[0] as [string, { path: string }])[1].path).toBe(
        'A87654321/2026/10/S-100/1000/TRANSFER/F-1_inv-1.pdf',
      );
    });

    it('cannot be tricked into another folder by the codes of the data', async () => {
      await adapter.archive(
        payload({ supplierExternalId: '../../etc', legalEntityExternalId: '..\\..\\x' }),
      );

      const { path } = (writer.write.mock.calls[0] as [string, { path: string }])[1];
      expect(path.split('/')).not.toContain('..');
      expect(path.startsWith('/')).toBe(false);
      expect(path.split('/').length).toBe(7);
    });

    describe('a legal entity without a file storage', () => {
      it.each([
        ['a null archiveFileStorageId', { id: 'le-1', archiveFileStorageId: null }],
        ['an undefined archiveFileStorageId', { id: 'le-1' }],
        ['no legal entity at all', null],
      ])(
        'fails with CONFIGURATION_INCOMPLETE and never calls the tools port for %s',
        async (_label, legalEntity) => {
          findLegalEntity.main.mockResolvedValue(legalEntity);

          const failure = await portFailureOf(() => adapter.archive(payload()));

          expect(failure.code).toBe(CODE.CONFIGURATION_INCOMPLETE);
          expect(failure.isConfigurationError).toBe(true);
          expect(writer.write).not.toHaveBeenCalled();
        },
      );
    });

    describe('a failure of the write', () => {
      it.each([
        [FILE_STORAGE_ERROR_CODE.INVALID_SECRET, CODE.CONFIGURATION_INCOMPLETE, true],
        [FILE_STORAGE_ERROR_CODE.INVALID_CREDENTIALS, CODE.INVALID_CREDENTIALS, true],
        [FILE_STORAGE_ERROR_CODE.HOST_KEY_MISMATCH, CODE.HOST_KEY_MISMATCH, true],
        [FILE_STORAGE_ERROR_CODE.CONNECTION_FAILED, CODE.CONNECTION_FAILED, false],
        [FILE_STORAGE_ERROR_CODE.WRITE_FAILED, CODE.UPLOAD_FAILED, false],
      ] as [FileStorageErrorCode, string, boolean][])(
        '%s becomes %s (configuration error: %s)',
        async (toolsCode, code, isConfigurationError) => {
          writer.write.mockRejectedValue(new FileStorageError(toolsCode, 'writer failure'));

          const failure = await portFailureOf(() => adapter.archive(payload()));

          expect(failure.code).toBe(code);
          expect(failure.isConfigurationError).toBe(isConfigurationError);
        },
      );

      it('rethrows TARGET_EXISTS as it is: with overwrite it is a bug, not an archive failure', async () => {
        const failure = new FileStorageError(FILE_STORAGE_ERROR_CODE.TARGET_EXISTS, 'exists');
        writer.write.mockRejectedValue(failure);

        await expect(adapter.archive(payload())).rejects.toBe(failure);
      });

      it('lets an unexpected error through as it is', async () => {
        const failure = new TypeError('boom');
        writer.write.mockRejectedValue(failure);

        await expect(adapter.archive(payload())).rejects.toBe(failure);
      });

      it('never carries more text than the writer error message', async () => {
        writer.write.mockRejectedValue(
          new FileStorageError(
            FILE_STORAGE_ERROR_CODE.WRITE_FAILED,
            'The server did not store the file',
          ),
        );

        const failure = await portFailureOf(() => adapter.archive(payload()));

        expect(failure.message).toBe('The server did not store the file');
      });
    });
  });

  describe('testConnection', () => {
    it('delegates to the tools port with the file storage of the legal entity and answers success', async () => {
      await expect(adapter.testConnection('le-1')).resolves.toEqual({ success: true });

      expect(findLegalEntity.main).toHaveBeenCalledWith('le-1');
      expect(writer.testConnection).toHaveBeenCalledWith(FILE_STORAGE_ID);
    });

    it.each([
      ['a null archiveFileStorageId', { id: 'le-1', archiveFileStorageId: null }],
      ['no legal entity', null],
    ])(
      'answers CONFIGURATION_INCOMPLETE without calling the tools port for %s',
      async (_label, legalEntity) => {
        findLegalEntity.main.mockResolvedValue(legalEntity);

        await expect(adapter.testConnection('le-1')).resolves.toEqual({
          success: false,
          errorCode: 'CONFIGURATION_INCOMPLETE',
        });
        expect(writer.testConnection).not.toHaveBeenCalled();
        expect(writer.write).not.toHaveBeenCalled();
      },
    );

    it.each([
      [FILE_STORAGE_ERROR_CODE.INVALID_SECRET, 'CONFIGURATION_INCOMPLETE'],
      [FILE_STORAGE_ERROR_CODE.INVALID_CREDENTIALS, 'INVALID_CREDENTIALS'],
      [FILE_STORAGE_ERROR_CODE.HOST_KEY_MISMATCH, 'HOST_KEY_MISMATCH'],
      [FILE_STORAGE_ERROR_CODE.CONNECTION_FAILED, 'CONNECTION_FAILED'],
      [FILE_STORAGE_ERROR_CODE.WRITE_FAILED, 'UPLOAD_FAILED'],
    ] as [FileStorageErrorCode, string][])(
      'answers the writer code %s as the archive code %s, never as an exception',
      async (toolsCode, errorCode) => {
        writer.testConnection.mockResolvedValue({ success: false, errorCode: toolsCode });

        await expect(adapter.testConnection('le-1')).resolves.toEqual({
          success: false,
          errorCode,
        });
      },
    );

    it('refuses to translate TARGET_EXISTS: a probe over overwrite cannot conflict', async () => {
      writer.testConnection.mockResolvedValue({
        success: false,
        errorCode: FILE_STORAGE_ERROR_CODE.TARGET_EXISTS,
      });

      await expect(adapter.testConnection('le-1')).rejects.toThrow(/unexpected code/);
    });

    it('lets an unexpected error through as it is', async () => {
      const failure = new TypeError('boom');
      writer.testConnection.mockRejectedValue(failure);

      await expect(adapter.testConnection('le-1')).rejects.toBe(failure);
    });
  });
});
