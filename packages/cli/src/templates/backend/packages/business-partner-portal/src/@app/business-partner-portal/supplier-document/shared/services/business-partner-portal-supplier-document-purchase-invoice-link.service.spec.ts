import { BusinessPartnerPortalFindSupplierDocumentService } from '@app/business-partner-portal/supplier-document/index.js';
import { ConflictException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { BusinessPartnerPortalSupplierDocumentPurchaseInvoiceLinkService } from './business-partner-portal-supplier-document-purchase-invoice-link.service.js';

describe('BusinessPartnerPortalSupplierDocumentPurchaseInvoiceLinkService', () => {
  let service: BusinessPartnerPortalSupplierDocumentPurchaseInvoiceLinkService;
  const findSupplierDocumentService = { main: vi.fn() };

  const invoiceId = 'invoice-uuid-1';
  const existingDoc = { id: 'other-doc-uuid', purchaseInvoiceHeaderId: invoiceId };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalSupplierDocumentPurchaseInvoiceLinkService,
        {
          provide: BusinessPartnerPortalFindSupplierDocumentService,
          useValue: findSupplierDocumentService,
        },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalSupplierDocumentPurchaseInvoiceLinkService);
  });

  it('(a) passes when no active document is linked, querying GLOBALLY (constraint = undefined)', async () => {
    findSupplierDocumentService.main.mockResolvedValue(null);

    await expect(
      service.assertPurchaseInvoiceHeaderNotAlreadyLinked(invoiceId),
    ).resolves.toBeUndefined();

    // Uniqueness is GLOBAL by design (non-partial DB index): the guard must
    // NEVER forward a client-controlled constraint as the 2nd argument, or a
    // crafted `where` could filter out the conflicting row and defeat the check.
    expect(findSupplierDocumentService.main).toHaveBeenCalledWith(
      { where: { purchaseInvoiceHeaderId: { eq: invoiceId } } },
      undefined,
      undefined,
    );
  });

  it('(b) throws ConflictException when another active document already links the invoice', async () => {
    findSupplierDocumentService.main.mockResolvedValue(existingDoc);

    await expect(
      service.assertPurchaseInvoiceHeaderNotAlreadyLinked(invoiceId),
    ).rejects.toThrow(ConflictException);
  });

  it('(c) passes on update when the only match is the record being updated itself', async () => {
    // The guard must EXCLUDE the record under update (id != excludeId); the
    // find service therefore returns null once its own row is filtered out.
    findSupplierDocumentService.main.mockResolvedValue(null);
    const selfId = 'self-doc-uuid';

    await expect(
      service.assertPurchaseInvoiceHeaderNotAlreadyLinked(invoiceId, selfId),
    ).resolves.toBeUndefined();

    expect(findSupplierDocumentService.main).toHaveBeenCalledWith(
      {
        where: {
          and: [{ purchaseInvoiceHeaderId: { eq: invoiceId } }, { id: { ne: selfId } }],
        },
      },
      undefined,
      undefined,
    );
  });

  it('(d) passes without querying when purchaseInvoiceHeaderId is null/absent', async () => {
    await expect(
      service.assertPurchaseInvoiceHeaderNotAlreadyLinked(null),
    ).resolves.toBeUndefined();
    await expect(
      service.assertPurchaseInvoiceHeaderNotAlreadyLinked(undefined),
    ).resolves.toBeUndefined();

    expect(findSupplierDocumentService.main).not.toHaveBeenCalled();
  });
});
