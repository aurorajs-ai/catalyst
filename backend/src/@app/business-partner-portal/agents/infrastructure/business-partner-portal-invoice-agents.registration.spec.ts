import {
  BUSINESS_PARTNER_PORTAL_INVOICE_FIELDS_AGENT,
  BUSINESS_PARTNER_PORTAL_INVOICE_REVIEW_AGENT,
  BUSINESS_PARTNER_PORTAL_INVOICE_STEP_ONE_AGENT,
} from '@app/business-partner-portal/agents/index.js';

import { BusinessPartnerPortalInvoiceAgentsRegistration } from './business-partner-portal-invoice-agents.registration.js';

describe('BusinessPartnerPortalInvoiceAgentsRegistration', () => {
  const registrar = { register: vi.fn() };
  const findDocument = { main: vi.fn() };
  const fileManager = { readFile: vi.fn(), uploadFiles: vi.fn(), deleteFile: vi.fn() };

  const definitionReader = { listActiveDefinitions: vi.fn() };

  const register = () => {
    new BusinessPartnerPortalInvoiceAgentsRegistration(
      registrar,
      findDocument as never,
      fileManager as never,
      definitionReader as never,
    ).onModuleInit();

    return registrar.register.mock.calls;
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('declares the three invoice agents', () => {
    expect(register().map(([definition]) => definition)).toEqual([
      BUSINESS_PARTNER_PORTAL_INVOICE_STEP_ONE_AGENT,
      BUSINESS_PARTNER_PORTAL_INVOICE_FIELDS_AGENT,
      BUSINESS_PARTNER_PORTAL_INVOICE_REVIEW_AGENT,
    ]);
  });

  it('reads the document of a run again from its supplier document', async () => {
    const [, { readDocument }] = register()[0]!;
    findDocument.main.mockResolvedValue({
      file: {
        filename: 'invoice.pdf',
        mimetype: 'application/pdf',
        relativePathSegments: ['supplier-document'],
        visibility: 'private',
      },
    });
    fileManager.readFile.mockResolvedValue(Buffer.from('bytes'));

    await expect(readDocument('document-1')).resolves.toStrictEqual({
      mediaType: 'application/pdf',
      content: Buffer.from('bytes'),
      reference: 'document-1',
    });
    expect(findDocument.main).toHaveBeenCalledWith('document-1');
    expect(fileManager.readFile).toHaveBeenCalledWith({
      filename: 'invoice.pdf',
      relativePathSegments: ['supplier-document'],
      containerName: undefined,
      visibility: 'private',
    });
  });

  it('fails naming the document when it has no stored file', async () => {
    const [, { readDocument }] = register()[0]!;
    findDocument.main.mockResolvedValue({ file: null });

    await expect(readDocument('document-1')).rejects.toThrow('document-1');
  });

  it('stores of a step one answer only the extra fields of an active plain definition', async () => {
    definitionReader.listActiveDefinitions.mockImplementation(async (entityType: string) =>
      entityType === 'BusinessPartnerPortalPurchaseInvoiceHeader'
        ? [
            { id: 'd-1', key: 'accessPin', type: 'ENCRYPTED' },
            { id: 'd-2', key: 'poNumber', type: 'TEXT' },
          ]
        : [{ id: 'd-3', key: 'lotSecret', type: 'ENCRYPTED' }],
    );
    const [[, { removeSecrets }], [, fields], [, review]] = register();
    const answer = {
      header: { total: 1 },
      extraFields: [
        { name: 'accessPin', value: '1234' },
        { name: 'poNumber', value: 'PO-1' },
        { name: 'lotSecret', value: 'L-9' },
        // The model misspelled an ENCRYPTED one, or its definition is no longer active.
        { name: 'AccessPin', value: '1234' },
      ],
    };

    await expect(removeSecrets(answer)).resolves.toStrictEqual({
      header: { total: 1 },
      extraFields: [{ name: 'poNumber', value: 'PO-1' }],
    });
    // Accepted and expected values may be partial.
    await expect(removeSecrets({ header: { total: 1 } })).resolves.toStrictEqual({
      header: { total: 1 },
    });
    expect(answer.extraFields).toHaveLength(4);
    expect(fields.removeSecrets).toBeUndefined();
    expect(review.removeSecrets).toBeUndefined();
  });
});
