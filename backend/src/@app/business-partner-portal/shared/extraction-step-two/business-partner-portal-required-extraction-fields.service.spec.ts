import {
  BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum,
  BusinessPartnerPortalExtractionFieldOriginEnum as Origin,
  BusinessPartnerPortalExtractionFieldScopeEnum as Scope,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalExtractionProfileService } from '../services/business-partner-portal-extraction-profile.service.js';
import { BusinessPartnerPortalExtractionStepTwoCurrentValuesService } from './business-partner-portal-extraction-step-two-current-values.service.js';
import { BusinessPartnerPortalRequiredExtractionFieldsService } from './business-partner-portal-required-extraction-fields.service.js';

describe('BusinessPartnerPortalRequiredExtractionFieldsService', () => {
  const profileService = { main: vi.fn() };
  const currentValuesService = { main: vi.fn() };
  const createTraceService = { main: vi.fn() };
  let service: BusinessPartnerPortalRequiredExtractionFieldsService;

  const profileField = (overrides: Record<string, unknown>) => ({
    extractionFieldId: 'f-1',
    scope: Scope.HEADER,
    origin: Origin.CUSTOM,
    code: 'agencyCode',
    dictionaryContext: null,
    profileContext: null,
    isRequired: true,
    admittedValues: [],
    ...overrides,
  });

  const current = (custom: Record<string, unknown>) => ({
    header: { fixed: {}, custom },
    positions: [],
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    profileService.main.mockResolvedValue([profileField({})]);
    currentValuesService.main.mockResolvedValue(current({}));
    createTraceService.main.mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalRequiredExtractionFieldsService,
        { provide: BusinessPartnerPortalExtractionProfileService, useValue: profileService },
        {
          provide: BusinessPartnerPortalExtractionStepTwoCurrentValuesService,
          useValue: currentValuesService,
        },
        {
          provide: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
          useValue: createTraceService,
        },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalRequiredExtractionFieldsService);
  });

  describe('every required field has a value', () => {
    beforeEach(() => {
      currentValuesService.main.mockResolvedValue(current({ agencyCode: 'MAD01' }));
    });

    it('clears REQUIRED_FIELDS_MISSING and writes no trace', async () => {
      expect(await service.main('inv-1')).toEqual({
        set: [],
        clear: ['REQUIRED_FIELDS_MISSING'],
      });
      expect(createTraceService.main).not.toHaveBeenCalled();
    });

    it('ignores an optional field that is empty', async () => {
      profileService.main.mockResolvedValue([profileField({ code: 'other', isRequired: false })]);

      expect(await service.main('inv-1')).toEqual({
        set: [],
        clear: ['REQUIRED_FIELDS_MISSING'],
      });
    });
  });

  describe('a required field is missing', () => {
    it('sets REQUIRED_FIELDS_MISSING', async () => {
      expect(await service.main('inv-1')).toEqual({
        set: ['REQUIRED_FIELDS_MISSING'],
        clear: [],
      });
    });

    it('writes the trace with the missing fields', async () => {
      await service.main('inv-1');

      expect(createTraceService.main).toHaveBeenCalledTimes(1);
      expect(createTraceService.main.mock.calls[0]![0]).toMatchObject({
        purchaseInvoiceHeaderId: 'inv-1',
        eventType:
          BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.REQUIRED_EXTRACTION_FIELDS_MISSING,
        accountId: null,
        detail: {
          missing: [
            {
              scope: Scope.HEADER,
              origin: Origin.CUSTOM,
              code: 'agencyCode',
              positionNumbers: null,
            },
          ],
        },
      });
    });

    it('names the positions that lack a required line field', async () => {
      profileService.main.mockResolvedValue([profileField({ scope: Scope.LINE, code: 'locator' })]);
      currentValuesService.main.mockResolvedValue({
        header: { fixed: {}, custom: {} },
        positions: [
          { id: 'p1', positionNumber: 1, fixed: {}, custom: { locator: 'A' } },
          { id: 'p3', positionNumber: 3, fixed: {}, custom: {} },
        ],
      });

      await service.main('inv-1');

      expect(createTraceService.main.mock.calls[0]![0].detail.missing).toEqual([
        { scope: Scope.LINE, origin: Origin.CUSTOM, code: 'locator', positionNumbers: [3] },
      ]);
    });

    it('lets a failed trace write reach the caller: the check must not report a half result', async () => {
      createTraceService.main.mockRejectedValue(new Error('trace insert failed'));

      await expect(service.main('inv-1')).rejects.toThrow('trace insert failed');
    });
  });

  it('reads the profile and the current values with the handler meta it receives', async () => {
    const handlerMeta = { repositoryOptions: { transaction: 'TX' } };

    await service.main('inv-1', handlerMeta as never);

    expect(profileService.main).toHaveBeenCalledWith('inv-1', handlerMeta);
    expect(currentValuesService.main).toHaveBeenCalledWith('inv-1', handlerMeta);
  });
});
