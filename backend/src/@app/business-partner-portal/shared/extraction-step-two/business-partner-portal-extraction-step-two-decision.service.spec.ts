import {
  BusinessPartnerPortalSupplierDocumentClassificationEnum,
  BusinessPartnerPortalExtractionFieldOriginEnum as Origin,
  BusinessPartnerPortalExtractionFieldScopeEnum as Scope,
} from '@api/graphql.js';
import { BusinessPartnerPortalGetExtractionFieldsService } from '@app/business-partner-portal/extraction-field/application/get/business-partner-portal-get-extraction-fields.service.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalGetSupplierDocumentsService } from '@app/business-partner-portal/supplier-document/application/get/business-partner-portal-get-supplier-documents.service.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalExtractionProfileService } from '../services/business-partner-portal-extraction-profile.service.js';
import { BusinessPartnerPortalExtractionDoubtReaderService } from './business-partner-portal-extraction-doubt-reader.service.js';
import { BusinessPartnerPortalExtractionStepTwoDecisionService } from './business-partner-portal-extraction-step-two-decision.service.js';

describe('BusinessPartnerPortalExtractionStepTwoDecisionService', () => {
  const findInvoiceService = { main: vi.fn() };
  const profileService = { main: vi.fn() };
  const getFieldsService = { main: vi.fn() };
  const getSupplierDocumentsService = { main: vi.fn() };
  const handlerMeta = { repositoryOptions: { transaction: 'TX' } };
  let service: BusinessPartnerPortalExtractionStepTwoDecisionService;

  const snapshot = {
    header: { invoiceDate: '2026-10-01' },
    positions: [],
    extraFields: [],
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    findInvoiceService.main.mockResolvedValue({ id: 'inv-1', extractedData: snapshot });
    profileService.main.mockResolvedValue([]);
    getFieldsService.main.mockResolvedValue([
      { scope: Scope.HEADER, origin: Origin.FIXED, code: 'invoiceDate', context: 'Date of issue' },
    ]);
    getSupplierDocumentsService.main.mockResolvedValue([
      { classification: BusinessPartnerPortalSupplierDocumentClassificationEnum.INVOICE },
    ]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalExtractionStepTwoDecisionService,
        BusinessPartnerPortalExtractionDoubtReaderService,
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findInvoiceService,
        },
        { provide: BusinessPartnerPortalExtractionProfileService, useValue: profileService },
        { provide: BusinessPartnerPortalGetExtractionFieldsService, useValue: getFieldsService },
        {
          provide: BusinessPartnerPortalGetSupplierDocumentsService,
          useValue: getSupplierDocumentsService,
        },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalExtractionStepTwoDecisionService);
  });

  it('feeds the effective profile, the dictionary and the stored snapshot to the decision', async () => {
    profileService.main.mockResolvedValue([
      {
        extractionFieldId: 'f-0',
        scope: Scope.HEADER,
        origin: Origin.FIXED,
        code: 'invoiceDate',
        dictionaryContext: 'Date of issue',
        profileContext: null,
        isRequired: false,
        admittedValues: [],
      },
    ]);

    const { decision } = await service.main('inv-1');

    expect(decision.isNeeded).toBe(true);
    expect(decision.requestedFields).toEqual([
      expect.objectContaining({
        scope: Scope.HEADER,
        code: 'invoiceDate',
        dictionaryContext: 'Date of issue',
      }),
    ]);
  });

  it('returns the snapshot it read, so the caller reconciles against the same one', async () => {
    expect((await service.main('inv-1')).snapshot).toBe(snapshot);
  });

  it('is not needed when the profile is empty', async () => {
    expect((await service.main('inv-1')).decision).toEqual({
      isNeeded: false,
      requestedFields: [],
      reasons: [],
    });
  });

  it('is needed by the profile alone', async () => {
    profileService.main.mockResolvedValue([
      {
        extractionFieldId: 'f-1',
        scope: Scope.HEADER,
        origin: Origin.CUSTOM,
        code: 'agencyCode',
        dictionaryContext: null,
        profileContext: 'Top right',
        isRequired: true,
        admittedValues: [],
      },
    ]);

    expect((await service.main('inv-1')).decision.isNeeded).toBe(true);
  });

  it('treats an invoice with no snapshot as having none', async () => {
    findInvoiceService.main.mockResolvedValue({ id: 'inv-1', extractedData: null });

    const result = await service.main('inv-1');

    expect(result.snapshot).toBeNull();
    expect(result.decision.isNeeded).toBe(false);
  });

  it('passes the handler meta to the invoice and profile reads', async () => {
    await service.main('inv-1', handlerMeta as never);

    expect(findInvoiceService.main).toHaveBeenCalledWith('inv-1', {}, handlerMeta);
    expect(profileService.main).toHaveBeenCalledWith('inv-1', handlerMeta);
  });

  describe('doubtful document', () => {
    // Until the doubt reasons replace the confidences (step 10), a doubtful document blames no field.
    it('is not needed by the doubt alone: no field is named without a confidence', async () => {
      getSupplierDocumentsService.main.mockResolvedValue([
        { classification: BusinessPartnerPortalSupplierDocumentClassificationEnum.DOUBTFUL },
      ]);

      const { decision, doubtCausingCodes } = await service.main('inv-1');

      expect(getSupplierDocumentsService.main).toHaveBeenCalledWith(
        { where: { purchaseInvoiceHeaderId: { eq: 'inv-1' } }, limit: 1 },
        undefined,
        undefined,
      );
      expect(doubtCausingCodes).toEqual([]);
      expect(decision.isNeeded).toBe(false);
    });
  });
});
