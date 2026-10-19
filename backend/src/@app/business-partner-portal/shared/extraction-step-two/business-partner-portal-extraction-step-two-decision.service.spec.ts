import { BusinessPartnerKeysEnum } from '@api/business-partner-portal/shared/types/index.js';
import {
  BusinessPartnerPortalExtractionFieldOriginEnum as Origin,
  BusinessPartnerPortalExtractionFieldScopeEnum as Scope,
} from '@api/graphql.js';
import { BusinessPartnerPortalGetExtractionFieldsService } from '@app/business-partner-portal/extraction-field/application/get/business-partner-portal-get-extraction-fields.service.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { TOOLS_KEY_VALUE_CONFIG } from '@bridges/tools/key-value/ports/index.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalExtractionProfileService } from '../services/business-partner-portal-extraction-profile.service.js';
import { BusinessPartnerPortalExtractionStepTwoDecisionService } from './business-partner-portal-extraction-step-two-decision.service.js';

describe('BusinessPartnerPortalExtractionStepTwoDecisionService', () => {
  const THRESHOLD_KEY =
    BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_CONFIDENCE_THRESHOLD;
  const findInvoiceService = { main: vi.fn() };
  const profileService = { main: vi.fn() };
  const getFieldsService = { main: vi.fn() };
  const keyValueConfig = { getKeyValue: vi.fn(), setKeyValue: vi.fn() };
  const handlerMeta = { repositoryOptions: { transaction: 'TX' } };
  let service: BusinessPartnerPortalExtractionStepTwoDecisionService;

  const snapshot = {
    header: { invoiceDate: '2026-10-01', confidence: { invoiceDate: 0.6 } },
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
    keyValueConfig.getKeyValue.mockResolvedValue(0.8);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalExtractionStepTwoDecisionService,
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findInvoiceService,
        },
        { provide: BusinessPartnerPortalExtractionProfileService, useValue: profileService },
        { provide: BusinessPartnerPortalGetExtractionFieldsService, useValue: getFieldsService },
        { provide: TOOLS_KEY_VALUE_CONFIG, useValue: keyValueConfig },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalExtractionStepTwoDecisionService);
  });

  it('feeds the effective profile, the dictionary, the stored snapshot and the key-value threshold to the decision', async () => {
    const { decision } = await service.main('inv-1');

    expect(decision.isNeeded).toBe(true);
    expect(decision.requestedFields).toEqual([
      expect.objectContaining({
        scope: Scope.HEADER,
        code: 'invoiceDate',
        dictionaryContext: 'Date of issue',
        profileContext: null,
      }),
    ]);
    expect(keyValueConfig.getKeyValue).toHaveBeenCalledWith(THRESHOLD_KEY);
  });

  it('returns the snapshot it read, so the caller reconciles against the same one', async () => {
    expect((await service.main('inv-1')).snapshot).toBe(snapshot);
  });

  it('is not needed when the profile is empty and the threshold is null', async () => {
    keyValueConfig.getKeyValue.mockResolvedValue(null);

    expect((await service.main('inv-1')).decision).toEqual({
      isNeeded: false,
      requestedFields: [],
      reasons: [],
    });
  });

  it('is needed by the profile alone, with a null threshold', async () => {
    keyValueConfig.getKeyValue.mockResolvedValue(null);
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

  it('fails visibly on an invalid threshold', async () => {
    keyValueConfig.getKeyValue.mockResolvedValue('high');

    await expect(service.main('inv-1')).rejects.toThrow(THRESHOLD_KEY);
  });

  it('passes the handler meta to the invoice and profile reads', async () => {
    await service.main('inv-1', handlerMeta as never);

    expect(findInvoiceService.main).toHaveBeenCalledWith('inv-1', {}, handlerMeta);
    expect(profileService.main).toHaveBeenCalledWith('inv-1', handlerMeta);
  });
});
