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
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    findInvoiceService.main.mockResolvedValue({
      id: 'inv-1',
      extractedData: snapshot,
      isDoubtResolved: false,
    });
    profileService.main.mockResolvedValue([]);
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
        {
          provide: BusinessPartnerPortalGetSupplierDocumentsService,
          useValue: getSupplierDocumentsService,
        },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalExtractionStepTwoDecisionService);
  });

  it('feeds the effective profile and the stored snapshot to the decision', async () => {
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

  it('returns the discrepancies the invoice stores, so a run that reads part of the profile keeps the rest', async () => {
    const discrepancy = { scope: Scope.HEADER, origin: Origin.CUSTOM, code: 'a', positionId: null };
    findInvoiceService.main.mockResolvedValue({
      id: 'inv-1',
      extractedData: snapshot,
      isDoubtResolved: false,
      stepTwoDiscrepancies: [discrepancy],
    });

    expect((await service.main('inv-1')).stepTwoDiscrepancies).toEqual([discrepancy]);
  });

  it('asks only what the stored snapshot says no successful run asked yet', async () => {
    const field = (code: string) => ({
      extractionFieldId: `f-${code}`,
      scope: Scope.HEADER,
      origin: Origin.CUSTOM,
      code,
      dictionaryContext: null,
      profileContext: 'Top right',
      isRequired: false,
      admittedValues: [],
    });
    findInvoiceService.main.mockResolvedValue({
      id: 'inv-1',
      extractedData: {
        ...snapshot,
        stepTwo: {
          requested: [
            {
              scope: Scope.HEADER,
              origin: Origin.CUSTOM,
              code: 'asked',
              dictionaryContext: null,
              profileContext: 'Top right',
              admittedValues: [],
            },
          ],
        },
      },
      isDoubtResolved: false,
    });
    profileService.main.mockResolvedValue([field('asked'), field('added')]);

    const { decision } = await service.main('inv-1');

    expect(decision.requestedFields.map(({ code }) => code)).toEqual(['added']);
  });

  it('fails visibly on a stepTwo record that is not a list of requests, instead of re-asking everything', async () => {
    findInvoiceService.main.mockResolvedValue({
      id: 'inv-1',
      extractedData: { ...snapshot, stepTwo: { requested: 'all' } },
      isDoubtResolved: false,
    });

    await expect(service.main('inv-1')).rejects.toThrow('does not have its expected shape');
  });

  it('is not needed when the profile is empty', async () => {
    expect((await service.main('inv-1')).decision).toEqual({
      isNeeded: false,
      requestedFields: [],
      reasons: [],
      isDoubtUnresolved: false,
      doubtReview: null,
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
    findInvoiceService.main.mockResolvedValue({
      id: 'inv-1',
      extractedData: null,
      isDoubtResolved: false,
    });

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
    const doubtful = () =>
      getSupplierDocumentsService.main.mockResolvedValue([
        { classification: BusinessPartnerPortalSupplierDocumentClassificationEnum.DOUBTFUL },
      ]);

    it('is needed by the doubt alone and asks the doubt review', async () => {
      doubtful();

      const { decision } = await service.main('inv-1');

      expect(getSupplierDocumentsService.main).toHaveBeenCalledWith(
        { where: { purchaseInvoiceHeaderId: { eq: 'inv-1' } }, limit: 1 },
        undefined,
        undefined,
      );
      expect(decision.isNeeded).toBe(true);
      expect(decision.isDoubtUnresolved).toBe(true);
      expect(decision.doubtReview).not.toBeNull();
    });

    it('is no longer doubtful once the invoice is marked isDoubtResolved', async () => {
      doubtful();
      findInvoiceService.main.mockResolvedValue({
        id: 'inv-1',
        extractedData: snapshot,
        isDoubtResolved: true,
      });

      const { decision } = await service.main('inv-1');

      expect(decision.isNeeded).toBe(false);
      expect(decision.doubtReview).toBeNull();
    });
  });
});
