import {
  BusinessPartnerPortalSupplierDocumentClassificationEnum,
  BusinessPartnerPortalExtractionFieldOriginEnum as Origin,
  BusinessPartnerPortalExtractionFieldScopeEnum as Scope,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalGetSupplierDocumentsService } from '@app/business-partner-portal/supplier-document/application/get/business-partner-portal-get-supplier-documents.service.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalExtractionProfileService } from '../services/business-partner-portal-extraction-profile.service.js';
import { BusinessPartnerPortalExtractionDoubtReaderService } from './business-partner-portal-extraction-doubt-reader.service.js';
import { BusinessPartnerPortalExtractionStepTwoDecisionService } from './business-partner-portal-extraction-step-two-decision.service.js';

describe('BusinessPartnerPortalExtractionStepTwoDecisionService', () => {
  const findInvoiceService = { main: vi.fn() };
  const profileService = { main: vi.fn() };
  const getSupplierDocumentsService = { main: vi.fn() };
  const handlerMeta = { repositoryOptions: { transaction: 'TX' } };
  let service: BusinessPartnerPortalExtractionStepTwoDecisionService;

  const snapshot = {
    header: { invoiceDate: '2026-10-01' },
    positions: [],
    extraFields: [],
    doubtReasons: [],
  };

  const profileFieldRow = (code: string, origin = Origin.CUSTOM) => ({
    extractionFieldId: `f-${code}`,
    scope: Scope.HEADER,
    origin,
    code,
    dictionaryContext: null,
    profileContext: 'Top right',
    isRequired: true,
    admittedValues: [],
  });

  const classifiedAs = (classification: BusinessPartnerPortalSupplierDocumentClassificationEnum) =>
    getSupplierDocumentsService.main.mockResolvedValue([{ classification }]);

  beforeEach(async () => {
    vi.clearAllMocks();
    findInvoiceService.main.mockResolvedValue({
      id: 'inv-1',
      extractedData: snapshot,
      doubtAcceptedAt: null,
    });
    profileService.main.mockResolvedValue([]);
    classifiedAs(BusinessPartnerPortalSupplierDocumentClassificationEnum.INVOICE);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalExtractionStepTwoDecisionService,
        BusinessPartnerPortalExtractionDoubtReaderService,
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findInvoiceService,
        },
        { provide: BusinessPartnerPortalExtractionProfileService, useValue: profileService },
        {
          provide: BusinessPartnerPortalGetSupplierDocumentsService,
          useValue: getSupplierDocumentsService,
        },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalExtractionStepTwoDecisionService);
  });

  it('feeds the effective profile and the stored snapshot to the decision', async () => {
    profileService.main.mockResolvedValue([profileFieldRow('agencyCode')]);

    const { decision, snapshot: read } = await service.main('inv-1');

    expect(decision.isNeeded).toBe(true);
    expect(decision.requestedFields).toEqual([
      expect.objectContaining({ code: 'agencyCode', profileContext: 'Top right' }),
    ]);
    expect(read).toBe(snapshot);
  });

  it('is not needed when the profile is empty and the doubt is closed', async () => {
    expect((await service.main('inv-1')).decision).toEqual({
      isNeeded: false,
      requestedFields: [],
      isReconciliationRequested: false,
      isDoubtOpen: false,
      reconciledFields: [],
      reasons: [],
    });
  });

  it('reads no threshold: an invoice whose snapshot is an old one with confidences and one without both read', async () => {
    const old = {
      header: { invoiceDate: '2026-10-01', confidence: { invoiceDate: 0.1 } },
      positions: [{ position: { positionNumber: 1 }, confidence: { description: 0.2 } }],
      extraFields: [{ name: 'agencyCode', value: 'MAD01', confidence: 0.3 }],
    };
    findInvoiceService.main.mockResolvedValue({ id: 'inv-1', extractedData: old });

    const fromOld = await service.main('inv-1');
    findInvoiceService.main.mockResolvedValue({ id: 'inv-1', extractedData: snapshot });
    const fromNew = await service.main('inv-1');

    expect(fromOld.snapshot).toBe(old);
    expect(fromOld.decision.isNeeded).toBe(false);
    expect(fromNew.snapshot).toBe(snapshot);
    expect(fromNew.decision.isNeeded).toBe(false);
  });

  it('treats an invoice with no snapshot as having none', async () => {
    findInvoiceService.main.mockResolvedValue({ id: 'inv-1', extractedData: null });

    const result = await service.main('inv-1');

    expect(result.snapshot).toBeNull();
    expect(result.decision.isNeeded).toBe(false);
  });

  it.each([
    ['a header that is not an object', { header: 'x', positions: [] }],
    ['positions that are not a list', { header: {}, positions: {} }],
    ['a position without its row', { header: {}, positions: [{}] }],
    [
      'a step 2 record without its flag',
      { header: {}, positions: [], stepTwo: { readFields: [] } },
    ],
  ])('fails visibly on %s', async (_label, extractedData) => {
    findInvoiceService.main.mockResolvedValue({ id: 'inv-1', extractedData });

    await expect(service.main('inv-1')).rejects.toThrow('does not have its expected shape');
  });

  it('passes the handler meta to the invoice, profile and document reads', async () => {
    await service.main('inv-1', handlerMeta as never);

    expect(findInvoiceService.main).toHaveBeenCalledWith('inv-1', {}, handlerMeta);
    expect(profileService.main).toHaveBeenCalledWith('inv-1', handlerMeta);
    expect(getSupplierDocumentsService.main).toHaveBeenCalledWith(
      { where: { purchaseInvoiceHeaderId: { eq: 'inv-1' } }, limit: 1 },
      undefined,
      handlerMeta,
    );
  });

  describe('the doubt', () => {
    beforeEach(() => {
      classifiedAs(BusinessPartnerPortalSupplierDocumentClassificationEnum.DOUBTFUL);
    });

    it('is open for a DOUBTFUL document nobody accepted: step 2 is needed with no field to read', async () => {
      const { decision } = await service.main('inv-1');

      expect(decision.isDoubtOpen).toBe(true);
      expect(decision.isReconciliationRequested).toBe(true);
      expect(decision.isNeeded).toBe(true);
    });

    it('is closed once doubtAcceptedAt is set: nothing is requested', async () => {
      findInvoiceService.main.mockResolvedValue({
        id: 'inv-1',
        extractedData: snapshot,
        doubtAcceptedAt: '2026-11-01T10:00:00.000Z',
      });

      const { decision } = await service.main('inv-1');

      expect(decision.isDoubtOpen).toBe(false);
      expect(decision.isReconciliationRequested).toBe(false);
      expect(decision.isNeeded).toBe(false);
    });

    it('is not open for a document that is not DOUBTFUL, accepted or not', async () => {
      classifiedAs(BusinessPartnerPortalSupplierDocumentClassificationEnum.INVOICE);

      expect((await service.main('inv-1')).decision.isDoubtOpen).toBe(false);
    });

    it('folds a profile field the reconciliation reads into it', async () => {
      profileService.main.mockResolvedValue([
        profileFieldRow('totalAmount', Origin.FIXED),
        profileFieldRow('agencyCode'),
      ]);

      const { decision } = await service.main('inv-1');

      expect(decision.requestedFields.map(({ code }) => code)).toEqual(['agencyCode']);
      expect(decision.reconciledFields.map(({ code }) => code)).toEqual(['totalAmount']);
    });
  });
});
