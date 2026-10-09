import {
  BusinessPartnerPortalCreateBusinessPartnerHandler,
  BusinessPartnerPortalCreateBusinessPartnerService,
  BusinessPartnerPortalFindBusinessPartnerByIdService,
  BusinessPartnerPortalFindBusinessPartnerService,
  BusinessPartnerPortalUpdateBusinessPartnerByIdHandler,
  BusinessPartnerPortalUpdateBusinessPartnerByIdService,
} from '@app/business-partner-portal/business-partner/index.js';
import { BusinessPartnerPortalGetLegalEntitiesService } from '@app/business-partner-portal/legal-entity/index.js';
import {
  BusinessPartnerPortalCreatePartnerAddressHandler,
  BusinessPartnerPortalCreatePartnerAddressService,
  BusinessPartnerPortalFindPartnerAddressByIdService,
  BusinessPartnerPortalGetPartnerAddressesService,
  BusinessPartnerPortalUpdatePartnerAddressByIdHandler,
  BusinessPartnerPortalUpdatePartnerAddressByIdService,
} from '@app/business-partner-portal/partner-address/index.js';
import { BusinessPartnerPortalIamProvisioningService } from '@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { BUSINESS_PARTNER_PORTAL_COUNTRY_READER } from '@bridges/business-partner-portal/country/index.js';
import { Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Mock } from 'vitest';
import { BusinessPartnerPortalSapSupplierProjectionService } from './business-partner-portal-sap-supplier-projection.service.js';

const BP_ID = 'b1111111-b111-4111-8111-111111111111';
const TENANT_ID = 'a1111111-a111-4111-8111-111111111111';
const ENTITY_A = 'e1111111-e111-4111-8111-111111111111';
const ENTITY_B = 'e2222222-e222-4222-8222-222222222222';
const COUNTRY_ES = 'c1111111-c111-4111-8111-111111111111';
const ADDRESS_ID = 'd1111111-d111-4111-8111-111111111111';
const MANUAL_ADDRESS_ID = 'd2222222-d222-4222-8222-222222222222';
const OLD_SAP_ADDRESS_ID = 'd3333333-d333-4333-8333-333333333333';

const sapAddress = (overrides: Record<string, unknown> = {}) => ({
  AddressID: '28600',
  StreetName: 'Calle Mayor',
  HouseNumber: '12',
  CityName: 'Madrid',
  PostalCode: '28001',
  Country: 'ES',
  to_AddressUsage: { results: [{ AddressUsage: 'XXDEFAULT' }] },
  ...overrides,
});

const raw = (overrides: Record<string, unknown> = {}) => ({
  BusinessPartner: '1000667',
  Supplier: '1000667',
  BusinessPartnerFullName: ' WORLD 2 MEET, SLU',
  BusinessPartnerIsBlocked: false,
  IsMarkedForArchiving: false,
  to_BusinessPartnerTax: { results: [{ BPTaxType: 'ES1', BPTaxNumber: 'B12345678' }] },
  to_BusinessPartnerAddress: { results: [sapAddress()] },
  to_Supplier: { to_SupplierCompany: { results: [{ CompanyCode: 'I001' }] } },
  ...overrides,
});

const storedPartner = (overrides: Record<string, unknown> = {}) => ({
  id: BP_ID,
  tenantId: TENANT_ID,
  tenant: { id: TENANT_ID, name: 'Old name', code: 'old-code', isActive: true },
  externalId: '1000667',
  type: ['SUPPLIER'],
  tin: 'B00000000',
  tinKeys: ['B00000000'],
  purchasesFiscalPositionId: 'f1111111-f111-4111-8111-111111111111',
  email: 'ops@example.com',
  ...overrides,
});

const storedAddress = (overrides: Record<string, unknown> = {}) => ({
  id: ADDRESS_ID,
  externalId: '28600',
  tenantId: TENANT_ID,
  businessPartnerId: BP_ID,
  type: 'BILLING',
  addressLine1: 'Calle Mayor 12',
  city: 'Madrid',
  postalCode: '28001',
  countryId: COUNTRY_ES,
  isPrimary: true,
  isActive: true,
  ...overrides,
});

describe('BusinessPartnerPortalSapSupplierProjectionService', () => {
  let service: BusinessPartnerPortalSapSupplierProjectionService;
  let findPartnerService: { main: Mock };
  let findPartnerByIdService: { main: Mock };
  let createPartnerService: { main: Mock };
  let updatePartnerService: { main: Mock };
  let provisioning: {
    provisionTenantForBusinessPartnerCreate: Mock;
    splitBusinessPartnerUpdatePayload: Mock;
    syncTenantForBusinessPartnerUpdate: Mock;
  };
  let getLegalEntities: { main: Mock };
  let getAddresses: { main: Mock };
  let findAddressByIdService: { main: Mock };
  let createAddressService: { main: Mock };
  let updateAddressService: { main: Mock };
  let countryReader: { findCountryByIso3166Alpha2: Mock };
  let emit: Mock;
  let warn: Mock;

  const emitted = () => emit.mock.calls.map(([name]) => name as string);

  beforeEach(async () => {
    findPartnerService = { main: vi.fn().mockResolvedValue(null) };
    findPartnerByIdService = { main: vi.fn().mockResolvedValue(storedPartner()) };
    createPartnerService = { main: vi.fn().mockResolvedValue(undefined) };
    updatePartnerService = { main: vi.fn().mockResolvedValue(undefined) };
    provisioning = {
      // Same behaviour as the real service: the child tenant id becomes the partner tenantId.
      provisionTenantForBusinessPartnerCreate: vi.fn(
        async (payload: { tenantId?: string }, tenant: { id: string }) => {
          payload.tenantId = tenant.id;
        },
      ),
      splitBusinessPartnerUpdatePayload: vi.fn(
        ({ tenant, tenantId: _tenantId, ...corePayload }: Record<string, unknown>) => ({
          tenant,
          corePayload,
        }),
      ),
      syncTenantForBusinessPartnerUpdate: vi.fn().mockResolvedValue(undefined),
    };
    getLegalEntities = {
      main: vi.fn().mockResolvedValue([{ id: ENTITY_A, externalId: 'I001' }]),
    };
    getAddresses = { main: vi.fn().mockResolvedValue([]) };
    // The handler reads the address it updates: serve the one the test stored.
    findAddressByIdService = {
      main: vi.fn(async (id: string) => {
        const stored = (await getAddresses.main()) as { id: string }[];
        return stored.find((address) => address.id === id) ?? storedAddress({ id });
      }),
    };
    createAddressService = { main: vi.fn().mockResolvedValue(undefined) };
    updateAddressService = { main: vi.fn().mockResolvedValue(undefined) };
    countryReader = { findCountryByIso3166Alpha2: vi.fn().mockResolvedValue({ id: COUNTRY_ES }) };
    emit = vi.fn();
    warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined) as never;

    const db = { transaction: vi.fn((callback: (tx: unknown) => Promise<void>) => callback({})) };

    // The writers are the REAL handlers (so their validation, diff and events run); only the
    // services and repositories below them are replaced.
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalSapSupplierProjectionService,
        BusinessPartnerPortalCreateBusinessPartnerHandler,
        BusinessPartnerPortalUpdateBusinessPartnerByIdHandler,
        BusinessPartnerPortalCreatePartnerAddressHandler,
        BusinessPartnerPortalUpdatePartnerAddressByIdHandler,
        { provide: EventEmitter2, useValue: { emit } },
        { provide: DRIZZLE_CONNECTION, useValue: db },
        { provide: BusinessPartnerPortalIamProvisioningService, useValue: provisioning },
        { provide: BusinessPartnerPortalFindBusinessPartnerService, useValue: findPartnerService },
        {
          provide: BusinessPartnerPortalFindBusinessPartnerByIdService,
          useValue: findPartnerByIdService,
        },
        {
          provide: BusinessPartnerPortalCreateBusinessPartnerService,
          useValue: createPartnerService,
        },
        {
          provide: BusinessPartnerPortalUpdateBusinessPartnerByIdService,
          useValue: updatePartnerService,
        },
        { provide: BusinessPartnerPortalGetLegalEntitiesService, useValue: getLegalEntities },
        { provide: BusinessPartnerPortalGetPartnerAddressesService, useValue: getAddresses },
        {
          provide: BusinessPartnerPortalFindPartnerAddressByIdService,
          useValue: findAddressByIdService,
        },
        {
          provide: BusinessPartnerPortalCreatePartnerAddressService,
          useValue: createAddressService,
        },
        {
          provide: BusinessPartnerPortalUpdatePartnerAddressByIdService,
          useValue: updateAddressService,
        },
        { provide: BUSINESS_PARTNER_PORTAL_COUNTRY_READER, useValue: countryReader },
      ],
    }).compile();

    service = module.get(BusinessPartnerPortalSapSupplierProjectionService);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('project — business partner', () => {
    it('ignores a business partner that is not a supplier: no lookup, no write', async () => {
      await service.project(raw({ Supplier: '' }));

      expect(findPartnerService.main).not.toHaveBeenCalled();
      expect(createPartnerService.main).not.toHaveBeenCalled();
      expect(updatePartnerService.main).not.toHaveBeenCalled();
      expect(createAddressService.main).not.toHaveBeenCalled();
      expect(emit).not.toHaveBeenCalled();
    });

    it('finds the partner by the SAP number in externalId, with its tenant', async () => {
      await service.project(raw());

      expect(findPartnerService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { externalId: { eq: '1000667' } },
          relations: { tenant: true },
        }),
      );
    });

    describe('new supplier', () => {
      beforeEach(() => {
        findPartnerByIdService.main.mockImplementation(async (id: string) =>
          storedPartner({ id, tenantId: createPartnerService.main.mock.calls[0][0].tenantId }),
        );
      });

      it('creates it through the create handler with a fresh tenant, the tin and the legal entities', async () => {
        await service.project(raw());

        expect(createPartnerService.main).toHaveBeenCalledTimes(1);
        const [created] = createPartnerService.main.mock.calls[0];
        expect(created).toMatchObject({
          externalId: '1000667',
          type: ['SUPPLIER'],
          tin: 'B12345678',
          legalEntityIds: [ENTITY_A],
        });
        expect(created.id).toMatch(/^[0-9a-f-]{36}$/);
        expect(created.tenantId).toMatch(/^[0-9a-f-]{36}$/);
        expect(updatePartnerService.main).not.toHaveBeenCalled();
      });

      it('provisions the tenant with the trimmed SAP name through the IAM provisioning service', async () => {
        await service.project(raw());

        const [payload, tenant] =
          provisioning.provisionTenantForBusinessPartnerCreate.mock.calls[0];
        expect(tenant).toEqual({ id: payload.tenantId, name: 'WORLD 2 MEET, SLU', isActive: true });
      });

      it('creates the tenant inactive when SAP blocks the supplier', async () => {
        await service.project(raw({ BusinessPartnerIsBlocked: true }));

        expect(provisioning.provisionTenantForBusinessPartnerCreate.mock.calls[0][1]).toMatchObject(
          {
            isActive: false,
          },
        );
      });

      // The master declares `legalEntityIds` with minLength 1: the YAML decides, the sync does not
      // invent a legal entity nor skip the rule. The record fails and is visible to the operator.
      it('fails, creating nothing, when no company code matches a legal entity', async () => {
        getLegalEntities.main.mockResolvedValue([]);

        await expect(service.project(raw())).rejects.toMatchObject({
          response: {
            message: [
              expect.objectContaining({ message: expect.stringContaining('legalEntityIds') }),
            ],
          },
        });
        expect(createPartnerService.main).not.toHaveBeenCalled();
      });

      it('emits the created event that releases the invoices blocked without supplier', async () => {
        await service.project(raw());

        expect(emitted()).toContain('businessPartnerPortal.businessPartner.created');
      });

      it('stores a null tin when SAP has no tax number', async () => {
        await service.project(raw({ to_BusinessPartnerTax: { results: [] } }));

        expect(createPartnerService.main.mock.calls[0][0].tin).toBeNull();
      });
    });

    describe('existing supplier', () => {
      it('updates it through the update handler and creates no new tenant', async () => {
        findPartnerService.main.mockResolvedValue(storedPartner());

        await service.project(raw());

        expect(createPartnerService.main).not.toHaveBeenCalled();
        expect(provisioning.provisionTenantForBusinessPartnerCreate).not.toHaveBeenCalled();
        expect(updatePartnerService.main).toHaveBeenCalledTimes(1);
        expect(emitted()).toContain('businessPartnerPortal.businessPartner.updated');
      });

      it('syncs the SAP name and active flag on the existing tenant, keeping its code', async () => {
        findPartnerService.main.mockResolvedValue(storedPartner());

        await service.project(raw({ IsMarkedForArchiving: true }));

        expect(provisioning.syncTenantForBusinessPartnerUpdate).toHaveBeenCalledWith(
          TENANT_ID,
          expect.objectContaining({ name: 'Old name' }),
          { id: TENANT_ID, name: 'WORLD 2 MEET, SLU', code: 'old-code', isActive: false },
          expect.anything(),
        );
      });

      it('replaces the legal entity set with the one SAP assigns', async () => {
        findPartnerService.main.mockResolvedValue(storedPartner());
        getLegalEntities.main.mockResolvedValue([
          { id: ENTITY_A, externalId: 'I001' },
          { id: ENTITY_B, externalId: 'I001' },
        ]);

        await service.project(raw());

        expect(updatePartnerService.main.mock.calls[0][0].legalEntityIds).toEqual([
          ENTITY_A,
          ENTITY_B,
        ]);
      });

      it('keeps the other types the partner already has and adds SUPPLIER', async () => {
        findPartnerService.main.mockResolvedValue(storedPartner({ type: ['CUSTOMER'] }));

        await service.project(raw());

        expect(updatePartnerService.main.mock.calls[0][0].type).toEqual(['CUSTOMER', 'SUPPLIER']);
      });

      it('never writes nor clears the portal-owned fields, even though the partner has them set', async () => {
        findPartnerService.main.mockResolvedValue(storedPartner());

        await service.project(raw());

        const persisted = updatePartnerService.main.mock.calls[0][0];
        expect(persisted).not.toHaveProperty('purchasesFiscalPositionId');
        expect(persisted).not.toHaveProperty('email');
        expect(persisted).not.toHaveProperty('website');
        expect(persisted).not.toHaveProperty('phone');
        expect(persisted).not.toHaveProperty('meta');
        expect(persisted).not.toHaveProperty('externalId');
      });

      it('lets SAP overwrite the local edit of a synchronized field (nothing is locked)', async () => {
        findPartnerService.main.mockResolvedValue(storedPartner({ tin: 'EDITED-BY-USER' }));

        await service.project(raw());

        expect(updatePartnerService.main.mock.calls[0][0]).toMatchObject({ tin: 'B12345678' });
      });

      it('clears the tin when SAP no longer has one', async () => {
        findPartnerService.main.mockResolvedValue(storedPartner({ tin: 'B00000000' }));

        await service.project(raw({ to_BusinessPartnerTax: { results: [] } }));

        expect(updatePartnerService.main.mock.calls[0][0]).toMatchObject({ tin: null });
      });

      it('deactivates a blocked supplier without deleting it', async () => {
        findPartnerService.main.mockResolvedValue(storedPartner());

        await service.project(raw({ BusinessPartnerIsBlocked: true }));

        expect(provisioning.syncTenantForBusinessPartnerUpdate.mock.calls[0][2]).toMatchObject({
          isActive: false,
        });
        expect(updatePartnerService.main).toHaveBeenCalledTimes(1);
      });
    });

    describe('company codes', () => {
      it('looks the legal entities up by their externalId', async () => {
        await service.project(
          raw({
            to_Supplier: {
              to_SupplierCompany: { results: [{ CompanyCode: 'I001' }, { CompanyCode: 'I002' }] },
            },
          }),
        );

        expect(getLegalEntities.main).toHaveBeenCalledWith({
          where: { externalId: { in: ['I001', 'I002'] } },
        });
      });

      it('ignores a company code without legal entity, logs it with the partner and the code, and still projects', async () => {
        getLegalEntities.main.mockResolvedValue([{ id: ENTITY_A, externalId: 'I001' }]);
        findPartnerService.main.mockResolvedValue(storedPartner());

        await service.project(
          raw({
            to_Supplier: {
              to_SupplierCompany: { results: [{ CompanyCode: 'I001' }, { CompanyCode: 'ZZ99' }] },
            },
          }),
        );

        expect(updatePartnerService.main.mock.calls[0][0].legalEntityIds).toEqual([ENTITY_A]);
        const message = warn.mock.calls.map(([text]) => String(text)).join('\n');
        expect(message).toContain('1000667');
        expect(message).toContain('ZZ99');
        expect(message).not.toContain('I001');
      });

      it('does not query legal entities when the supplier has no company code, and the master rejects it', async () => {
        findPartnerService.main.mockResolvedValue(storedPartner());

        await expect(
          service.project(raw({ to_Supplier: { to_SupplierCompany: { results: [] } } })),
        ).rejects.toThrow();

        expect(getLegalEntities.main).not.toHaveBeenCalled();
        expect(updatePartnerService.main).not.toHaveBeenCalled();
      });
    });

    it('fails without writing when an expand is missing from the payload', async () => {
      await expect(
        service.project(raw({ to_BusinessPartnerTax: { __deferred: { uri: 'x' } } })),
      ).rejects.toThrow(/to_BusinessPartnerTax.*sap-pull-source/s);

      expect(createPartnerService.main).not.toHaveBeenCalled();
      expect(updatePartnerService.main).not.toHaveBeenCalled();
    });
  });

  describe('project — address', () => {
    beforeEach(() => {
      findPartnerService.main.mockResolvedValue(storedPartner());
    });

    it('creates the XXDEFAULT address as the primary active BILLING address of the partner', async () => {
      await service.project(raw());

      expect(createAddressService.main).toHaveBeenCalledTimes(1);
      expect(createAddressService.main.mock.calls[0][0]).toMatchObject({
        externalId: '28600',
        tenantId: TENANT_ID,
        businessPartnerId: BP_ID,
        type: 'BILLING',
        addressLine1: 'Calle Mayor 12',
        city: 'Madrid',
        postalCode: '28001',
        countryId: COUNTRY_ES,
        administrativeAreaLevel1Id: null,
        administrativeAreaLevel2Id: null,
        administrativeAreaLevel3Id: null,
        isPrimary: true,
        isActive: true,
      });
      expect(countryReader.findCountryByIso3166Alpha2).toHaveBeenCalledWith('ES');
      expect(emitted()).toContain('businessPartnerPortal.partnerAddress.created');
    });

    it('writes only the street when the address has no house number', async () => {
      await service.project(
        raw({ to_BusinessPartnerAddress: { results: [sapAddress({ HouseNumber: '' })] } }),
      );

      expect(createAddressService.main.mock.calls[0][0].addressLine1).toBe('Calle Mayor');
    });

    it('ignores the addresses that are not XXDEFAULT', async () => {
      await service.project(
        raw({
          to_BusinessPartnerAddress: {
            results: [
              sapAddress({
                AddressID: '1',
                CityName: 'Other',
                to_AddressUsage: { results: [{ AddressUsage: 'INVOICE' }] },
              }),
              sapAddress(),
            ],
          },
        }),
      );

      expect(createAddressService.main).toHaveBeenCalledTimes(1);
      expect(createAddressService.main.mock.calls[0][0]).toMatchObject({ externalId: '28600' });
    });

    it('looks the partner addresses up only within the partner', async () => {
      await service.project(raw());

      expect(getAddresses.main).toHaveBeenCalledWith({
        where: { businessPartnerId: { eq: BP_ID } },
      });
    });

    it('updates the existing address with the same externalId instead of creating another', async () => {
      getAddresses.main.mockResolvedValue([storedAddress({ city: 'Old city' })]);

      await service.project(raw());

      expect(createAddressService.main).not.toHaveBeenCalled();
      expect(updateAddressService.main).toHaveBeenCalledTimes(1);
      expect(updateAddressService.main.mock.calls[0][0]).toEqual({
        id: ADDRESS_ID,
        city: 'Madrid',
      });
      expect(emitted()).toContain('businessPartnerPortal.partnerAddress.updated');
    });

    it('lets SAP overwrite the local edit of a synchronized address field', async () => {
      getAddresses.main.mockResolvedValue([storedAddress({ addressLine1: 'Edited by the user' })]);

      await service.project(raw());

      expect(updateAddressService.main.mock.calls[0][0]).toMatchObject({
        addressLine1: 'Calle Mayor 12',
      });
    });

    it('writes nothing when the stored address already matches SAP', async () => {
      getAddresses.main.mockResolvedValue([storedAddress()]);

      await service.project(raw());

      expect(createAddressService.main).not.toHaveBeenCalled();
      expect(updateAddressService.main).not.toHaveBeenCalled();
    });

    it.each([
      ['null', null],
      ['empty', ''],
    ])(
      'never updates nor deactivates an address created by hand (externalId %s)',
      async (_label, externalId) => {
        getAddresses.main.mockResolvedValue([
          storedAddress({ id: MANUAL_ADDRESS_ID, externalId, isPrimary: true, isActive: true }),
        ]);

        await service.project(raw());

        expect(updateAddressService.main).not.toHaveBeenCalled();
        expect(createAddressService.main).toHaveBeenCalledTimes(1);
      },
    );

    it('deactivates a previous SAP address that is no longer the default, and only that one', async () => {
      getAddresses.main.mockResolvedValue([
        storedAddress({ id: OLD_SAP_ADDRESS_ID, externalId: '11111', isPrimary: true }),
        storedAddress({ id: MANUAL_ADDRESS_ID, externalId: null, isPrimary: true }),
        storedAddress(),
      ]);

      await service.project(raw());

      expect(updateAddressService.main).toHaveBeenCalledTimes(1);
      expect(updateAddressService.main.mock.calls[0][0]).toEqual({
        id: OLD_SAP_ADDRESS_ID,
        isActive: false,
        isPrimary: false,
      });
    });

    it('does not touch a previous SAP address that is already inactive', async () => {
      getAddresses.main.mockResolvedValue([
        storedAddress({
          id: OLD_SAP_ADDRESS_ID,
          externalId: '11111',
          isActive: false,
          isPrimary: false,
        }),
        storedAddress(),
      ]);

      await service.project(raw());

      expect(updateAddressService.main).not.toHaveBeenCalled();
    });

    it.each([
      ['street', { StreetName: '' }],
      ['city', { CityName: null }],
      ['country', { Country: '' }],
    ])(
      'skips the address with a warning when the %s is missing, and still projects the supplier',
      async (_label, missing) => {
        findPartnerService.main.mockResolvedValue(storedPartner());

        await service.project(
          raw({ to_BusinessPartnerAddress: { results: [sapAddress(missing)] } }),
        );

        expect(createAddressService.main).not.toHaveBeenCalled();
        expect(warn).toHaveBeenCalledWith(expect.stringContaining('1000667'));
        expect(updatePartnerService.main).toHaveBeenCalledTimes(1);
      },
    );

    it('skips the address with a warning when the country code does not resolve', async () => {
      countryReader.findCountryByIso3166Alpha2.mockResolvedValue(null);

      await service.project(
        raw({ to_BusinessPartnerAddress: { results: [sapAddress({ Country: 'ZZ' })] } }),
      );

      expect(createAddressService.main).not.toHaveBeenCalled();
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('ZZ'));
      expect(updatePartnerService.main).toHaveBeenCalledTimes(1);
    });

    it.each([
      ['a missing street', true, { StreetName: '' }],
      ['an unknown country', false, { Country: 'ZZ' }],
    ])(
      'leaves the stored SAP addresses as they are when the new default address has %s',
      async (_label, countryResolves, unprojectable) => {
        if (!countryResolves) {
          countryReader.findCountryByIso3166Alpha2.mockResolvedValue(null);
        }
        getAddresses.main.mockResolvedValue([
          storedAddress({ id: OLD_SAP_ADDRESS_ID, externalId: '11111', isPrimary: true }),
        ]);

        await service.project(
          raw({
            to_BusinessPartnerAddress: {
              results: [sapAddress({ AddressID: '22222', ...unprojectable })],
            },
          }),
        );

        expect(createAddressService.main).not.toHaveBeenCalled();
        expect(updateAddressService.main).not.toHaveBeenCalled();
      },
    );

    it('leaves every address alone when SAP sends no default address', async () => {
      getAddresses.main.mockResolvedValue([storedAddress({ externalId: '11111' })]);

      await service.project(raw({ to_BusinessPartnerAddress: { results: [] } }));

      expect(createAddressService.main).not.toHaveBeenCalled();
      expect(updateAddressService.main).not.toHaveBeenCalled();
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('1000667'));
    });
  });

  describe('deactivate', () => {
    it('sets the tenant of the partner inactive and writes nothing else', async () => {
      findPartnerService.main.mockResolvedValue(storedPartner());

      await service.deactivate('1000667');

      expect(provisioning.syncTenantForBusinessPartnerUpdate).toHaveBeenCalledWith(
        TENANT_ID,
        expect.objectContaining({ name: 'Old name' }),
        { id: TENANT_ID, name: 'Old name', code: 'old-code', isActive: false },
        expect.anything(),
      );
      const persisted = updatePartnerService.main.mock.calls[0][0];
      expect(Object.keys(persisted)).toEqual(['id']);
      expect(createPartnerService.main).not.toHaveBeenCalled();
    });

    it('does nothing when SAP deletes a partner the portal never projected', async () => {
      findPartnerService.main.mockResolvedValue(null);

      await service.deactivate('1000667');

      expect(updatePartnerService.main).not.toHaveBeenCalled();
      expect(provisioning.syncTenantForBusinessPartnerUpdate).not.toHaveBeenCalled();
    });
  });

  describe('invoices', () => {
    it('is never wired to an invoice writer: the supplier data copied into invoices stays as it was', () => {
      const sources = [
        './business-partner-portal-sap-supplier-projection.service.ts',
        './business-partner-portal-sap-supplier.parser.ts',
      ]
        .map((file) => readFileSync(fileURLToPath(new URL(file, import.meta.url)), 'utf8'))
        .join('\n');
      const importSpecifiers = [...sources.matchAll(/from\s+'([^']+)'/g)].map(([, from]) => from);

      expect(importSpecifiers.length).toBeGreaterThan(0);
      expect(importSpecifiers.filter((from) => /invoice/i.test(from))).toEqual([]);
    });
  });
});
