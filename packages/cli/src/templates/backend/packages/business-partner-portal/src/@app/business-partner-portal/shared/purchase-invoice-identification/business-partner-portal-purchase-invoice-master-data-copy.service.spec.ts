import { BusinessPartnerPortalFindBusinessPartnerByIdService } from '@app/business-partner-portal/business-partner/application/find/business-partner-portal-find-business-partner-by-id.service.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalGetPartnerAddressesService } from '@app/business-partner-portal/partner-address/application/get/business-partner-portal-get-partner-addresses.service.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService } from './business-partner-portal-purchase-invoice-master-data-copy.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService', () => {
  const INVOICE_ID = '11111111-1111-4111-8111-111111111111';
  const PARTNER_ID = '22222222-2222-4222-8222-222222222222';
  const LEGAL_ENTITY_ID = '33333333-3333-4333-8333-333333333333';
  const FISCAL_POSITION_ID = '44444444-4444-4444-8444-444444444444';

  const findPartnerService = { main: vi.fn() };
  const findLegalEntityService = { main: vi.fn() };
  const getAddressesService = { main: vi.fn() };
  let service: BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService;

  const partner = {
    id: PARTNER_ID,
    tin: 'B70000013',
    purchasesFiscalPositionId: FISCAL_POSITION_ID,
    tenant: { name: 'Acme Supplies SL' },
  };
  const invoice = {
    id: INVOICE_ID,
    supplierLegalName: 'ACME read by OCR',
    supplierTin: 'ESB70000013',
    fiscalPositionId: null as string | null,
    supplierAddressLine1: 'Calle OCR 1' as string | null,
    supplierAddressLine2: null as string | null,
    supplierCity: 'Ocrville' as string | null,
    supplierPostalCode: '00000' as string | null,
    supplierProvince: 'OCR province' as string | null,
    supplierCountryCode: 'PT' as string | null,
    legalEntityLegalName: 'ENTITY read by OCR',
    legalEntityTin: 'A111',
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    findPartnerService.main.mockResolvedValue(partner);
    getAddressesService.main.mockResolvedValue([]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService,
        {
          provide: BusinessPartnerPortalFindBusinessPartnerByIdService,
          useValue: findPartnerService,
        },
        {
          provide: BusinessPartnerPortalFindLegalEntityByIdService,
          useValue: findLegalEntityService,
        },
        { provide: BusinessPartnerPortalGetPartnerAddressesService, useValue: getAddressesService },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService);
  });

  describe('supplier', () => {
    const copy = (overrides: Partial<typeof invoice> = {}, origin = 'IDENTIFICATION' as const) =>
      service.supplier({
        invoice: { ...invoice, ...overrides },
        businessPartnerId: PARTNER_ID,
        origin,
        accountId: null,
      });

    it('reads the partner with its tenant relation', async () => {
      await copy();

      expect(findPartnerService.main).toHaveBeenCalledWith(
        PARTNER_ID,
        { relations: { tenant: true } },
        undefined,
      );
    });

    it('reads the partner and the billing addresses with the handler meta of the caller', async () => {
      const handlerMeta = { repositoryOptions: { transaction: { tag: 'caller-tx' } } };

      await service.supplier({
        invoice,
        businessPartnerId: PARTNER_ID,
        origin: 'IDENTIFICATION',
        accountId: null,
        handlerMeta: handlerMeta as never,
      });

      expect(findPartnerService.main).toHaveBeenCalledWith(
        PARTNER_ID,
        { relations: { tenant: true } },
        handlerMeta,
      );
      expect(getAddressesService.main).toHaveBeenCalledWith(
        expect.objectContaining({ order: [{ field: 'rowId', dir: 'asc' }] }),
        undefined,
        handlerMeta,
      );
    });

    it('copies the tenant name, the master tin and the fiscal position', async () => {
      const { changes } = await copy();

      expect(changes).toEqual({
        supplierLegalName: 'Acme Supplies SL',
        supplierTin: 'B70000013',
        fiscalPositionId: FISCAL_POSITION_ID,
      });
    });

    describe('billing address', () => {
      const ADDRESS_FIELDS = [
        'supplierAddressLine1',
        'supplierAddressLine2',
        'supplierCity',
        'supplierPostalCode',
        'supplierProvince',
        'supplierCountryCode',
      ];
      const billing = (overrides: object = {}) => ({
        id: 'addr-1',
        type: 'BILLING',
        isActive: true,
        isPrimary: false,
        addressLine1: 'Calle Mayor 1',
        addressLine2: 'Planta 2',
        city: 'Madrid',
        postalCode: '28001',
        country: { iso3166Alpha2: 'ES' },
        administrativeAreaLevel1: { name: 'Comunidad de Madrid' },
        administrativeAreaLevel2: { name: 'Madrid' },
        ...overrides,
      });
      const addressChanges = (changes: object) =>
        Object.fromEntries(Object.entries(changes).filter(([key]) => ADDRESS_FIELDS.includes(key)));

      it('reads the active BILLING addresses of the partner with the country and the two administrative areas', async () => {
        await copy();

        expect(getAddressesService.main).toHaveBeenCalledWith(
          {
            where: {
              businessPartnerId: { eq: PARTNER_ID },
              type: { eq: 'BILLING' },
              isActive: { eq: true },
            },
            relations: {
              country: true,
              administrativeAreaLevel1: true,
              administrativeAreaLevel2: true,
            },
            order: [{ field: 'rowId', dir: 'asc' }],
          },
          undefined,
          undefined,
        );
      });

      it('copies the six address columns, the country as ISO alpha-2 and the province as the level-2 name', async () => {
        getAddressesService.main.mockResolvedValue([billing()]);

        const { changes } = await copy();

        expect(addressChanges(changes)).toEqual({
          supplierAddressLine1: 'Calle Mayor 1',
          supplierAddressLine2: 'Planta 2',
          supplierCity: 'Madrid',
          supplierPostalCode: '28001',
          supplierProvince: 'Madrid',
          supplierCountryCode: 'ES',
        });
      });

      it('falls back to the level-1 name for the province when the address has no level 2', async () => {
        getAddressesService.main.mockResolvedValue([billing({ administrativeAreaLevel2: null })]);

        const { changes } = await copy();

        expect(changes.supplierProvince).toBe('Comunidad de Madrid');
      });

      it('copies the address ENTIRELY: an empty master field empties the invoice field', async () => {
        getAddressesService.main.mockResolvedValue([
          billing({
            addressLine2: null,
            postalCode: null,
            country: null,
            administrativeAreaLevel1: null,
            administrativeAreaLevel2: null,
          }),
        ]);

        const { changes } = await copy();

        expect(changes).toMatchObject({
          supplierAddressLine2: null,
          supplierPostalCode: null,
          supplierProvince: null,
          supplierCountryCode: null,
        });
      });

      it('takes the primary one when the partner has several active BILLING addresses', async () => {
        getAddressesService.main.mockResolvedValue([
          billing({ id: 'a', addressLine1: 'First', isPrimary: false }),
          billing({ id: 'b', addressLine1: 'Primary', isPrimary: true }),
        ]);

        const { changes } = await copy();

        expect(changes.supplierAddressLine1).toBe('Primary');
      });

      it('takes the first one by creation order when several are active and none is primary', async () => {
        getAddressesService.main.mockResolvedValue([
          billing({ id: 'a', addressLine1: 'First' }),
          billing({ id: 'b', addressLine1: 'Second' }),
        ]);

        const { changes } = await copy();

        expect(changes.supplierAddressLine1).toBe('First');
      });

      it('leaves the address untouched when the partner has no active BILLING address', async () => {
        getAddressesService.main.mockResolvedValue([]);

        const { changes, trace } = await copy();

        expect(addressChanges(changes)).toEqual({});
        expect(trace.detail.fields.map((field: { name: string }) => field.name)).not.toEqual(
          expect.arrayContaining(['supplierAddressLine1']),
        );
      });

      it('records every written address field in the trace with the previous value of the invoice', async () => {
        getAddressesService.main.mockResolvedValue([billing()]);

        const { trace } = await copy();

        expect(trace.detail.fields).toEqual(
          expect.arrayContaining([
            { name: 'supplierAddressLine1', previous: 'Calle OCR 1', next: 'Calle Mayor 1' },
            { name: 'supplierAddressLine2', previous: null, next: 'Planta 2' },
            { name: 'supplierCity', previous: 'Ocrville', next: 'Madrid' },
            { name: 'supplierPostalCode', previous: '00000', next: '28001' },
            { name: 'supplierProvince', previous: 'OCR province', next: 'Madrid' },
            { name: 'supplierCountryCode', previous: 'PT', next: 'ES' },
          ]),
        );
      });

      it('records the previous value and a null next when the master field is empty', async () => {
        getAddressesService.main.mockResolvedValue([billing({ postalCode: null })]);

        const { trace } = await copy();

        expect(trace.detail.fields).toContainEqual({
          name: 'supplierPostalCode',
          previous: '00000',
          next: null,
        });
      });
    });

    it('keeps the invoice CIF out of the result when the master tin is NULL', async () => {
      findPartnerService.main.mockResolvedValue({ ...partner, tin: null });

      const { changes, trace } = await copy();

      expect(changes).not.toHaveProperty('supplierTin');
      expect(changes.supplierLegalName).toBe('Acme Supplies SL');
      expect(trace.detail.fields.map((field: { name: string }) => field.name)).not.toContain(
        'supplierTin',
      );
    });

    it('does not preselect the fiscal position when the invoice already has one', async () => {
      const { changes } = await copy({ fiscalPositionId: 'existing-position' });

      expect(changes).not.toHaveProperty('fiscalPositionId');
    });

    it('does not write a fiscal position when the partner has none', async () => {
      findPartnerService.main.mockResolvedValue({ ...partner, purchasesFiscalPositionId: null });

      const { changes } = await copy();

      expect(changes).not.toHaveProperty('fiscalPositionId');
    });

    it('builds a trace line with origin, id and previous/new value of every written field', async () => {
      const { trace } = await service.supplier({
        invoice,
        businessPartnerId: PARTNER_ID,
        origin: 'MANUAL_ASSIGNMENT',
        accountId: 'account-1',
      });

      expect(trace).toEqual({
        id: expect.any(String),
        purchaseInvoiceHeaderId: INVOICE_ID,
        eventType: 'SUPPLIER_DATA_COPIED',
        accountId: 'account-1',
        detail: {
          origin: 'MANUAL_ASSIGNMENT',
          businessPartnerId: PARTNER_ID,
          fields: [
            { name: 'supplierLegalName', previous: 'ACME read by OCR', next: 'Acme Supplies SL' },
            { name: 'supplierTin', previous: 'ESB70000013', next: 'B70000013' },
            { name: 'fiscalPositionId', previous: null, next: FISCAL_POSITION_ID },
          ],
        },
      });
    });
  });

  it('copies the CURRENT master values when the supplier is assigned again after the master changed', async () => {
    const first = await service.supplier({
      invoice,
      businessPartnerId: PARTNER_ID,
      origin: 'IDENTIFICATION',
      accountId: null,
    });
    expect(first.changes).toMatchObject({
      supplierLegalName: 'Acme Supplies SL',
      supplierTin: 'B70000013',
    });

    findPartnerService.main.mockResolvedValue({
      ...partner,
      tin: 'B99999999',
      tenant: { name: 'Acme Renamed SL' },
    });
    const second = await service.supplier({
      invoice: { ...invoice, ...first.changes },
      businessPartnerId: PARTNER_ID,
      origin: 'RE_IDENTIFICATION',
      accountId: null,
    });

    expect(second.changes).toMatchObject({
      supplierLegalName: 'Acme Renamed SL',
      supplierTin: 'B99999999',
    });
    expect(second.trace.detail.fields).toEqual(
      expect.arrayContaining([{ name: 'supplierTin', previous: 'B70000013', next: 'B99999999' }]),
    );
  });

  describe('legal entity', () => {
    const entity = { id: LEGAL_ENTITY_ID, name: 'ACME Sur', legalName: null, tin: 'A70000120' };
    const copy = (origin = 'IDENTIFICATION' as const) =>
      service.legalEntity({ invoice, legalEntityId: LEGAL_ENTITY_ID, origin, accountId: null });

    it('reads the legal entity with the handler meta of the caller', async () => {
      findLegalEntityService.main.mockResolvedValue(entity);
      const handlerMeta = { repositoryOptions: { transaction: { tag: 'caller-tx' } } };

      await service.legalEntity({
        invoice,
        legalEntityId: LEGAL_ENTITY_ID,
        origin: 'IDENTIFICATION',
        accountId: null,
        handlerMeta: handlerMeta as never,
      });

      expect(findLegalEntityService.main).toHaveBeenCalledWith(
        LEGAL_ENTITY_ID,
        undefined,
        handlerMeta,
      );
    });

    it('prefers the legal name over the name', async () => {
      findLegalEntityService.main.mockResolvedValue({ ...entity, legalName: 'ACME Sur SA' });

      const { changes } = await copy();

      expect(changes).toEqual({ legalEntityLegalName: 'ACME Sur SA', legalEntityTin: 'A70000120' });
    });

    it('falls back to the name when the legal name is NULL', async () => {
      findLegalEntityService.main.mockResolvedValue(entity);

      const { changes } = await copy();

      expect(changes.legalEntityLegalName).toBe('ACME Sur');
    });

    it('leaves the invoice customer CIF out of the result when the master tin is NULL', async () => {
      findLegalEntityService.main.mockResolvedValue({ ...entity, tin: null });

      const { changes } = await copy();

      expect(changes).not.toHaveProperty('legalEntityTin');
    });

    it('copies the CURRENT master values when the legal entity is assigned again after the master changed', async () => {
      findLegalEntityService.main.mockResolvedValue(entity);
      const first = await copy();

      findLegalEntityService.main.mockResolvedValue({
        ...entity,
        legalName: 'ACME Sur Renamed SA',
        tin: 'A99999999',
      });
      const second = await service.legalEntity({
        invoice: { ...invoice, ...first.changes },
        legalEntityId: LEGAL_ENTITY_ID,
        origin: 'RE_IDENTIFICATION',
        accountId: null,
      });

      expect(first.changes).toEqual({
        legalEntityLegalName: 'ACME Sur',
        legalEntityTin: 'A70000120',
      });
      expect(second.changes).toEqual({
        legalEntityLegalName: 'ACME Sur Renamed SA',
        legalEntityTin: 'A99999999',
      });
    });

    it('builds a trace line with previous and new values', async () => {
      findLegalEntityService.main.mockResolvedValue(entity);

      const { trace } = await copy();

      expect(trace).toEqual({
        id: expect.any(String),
        purchaseInvoiceHeaderId: INVOICE_ID,
        eventType: 'LEGAL_ENTITY_DATA_COPIED',
        accountId: null,
        detail: {
          origin: 'IDENTIFICATION',
          legalEntityId: LEGAL_ENTITY_ID,
          fields: [
            { name: 'legalEntityLegalName', previous: 'ENTITY read by OCR', next: 'ACME Sur' },
            { name: 'legalEntityTin', previous: 'A111', next: 'A70000120' },
          ],
        },
      });
    });
  });
});
