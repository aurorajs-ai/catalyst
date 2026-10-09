import { BusinessPartnerPortalSapSupplierProjectionService } from '@app/business-partner-portal/shared/sap-supplier-projection/index.js';
import { KeyedHandlerRegistry } from '@aurora/modules/handler-registry/index.js';
import type { SapEvent } from '@bridges/sap-integration/sap-event/index.js';
import { DiscoveryModule } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { BusinessPartnerPortalBusinessPartnerProjectorAdapter } from './business-partner-portal-business-partner-projector.adapter.js';

const BP_CREATED = 'sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1';
const BP_CHANGED = 'sap.s4.beh.businesspartner.v1.BusinessPartner.Changed.v1';
const BP_DELETED = 'sap.s4.beh.businesspartner.v1.BusinessPartner.Deleted.v1';

const event = (
  type: string,
  data: Record<string, unknown> = { BusinessPartner: '1000667' },
): SapEvent => ({
  id: 'evt-0001',
  type,
  time: '2026-10-08T10:00:00Z',
  source: '/sap/bc/apc/sap/ems_bus',
  data,
});

describe('BusinessPartnerPortalBusinessPartnerProjectorAdapter', () => {
  let moduleRef: TestingModule;
  let adapter: BusinessPartnerPortalBusinessPartnerProjectorAdapter;
  let projection: { project: Mock; deactivate: Mock };

  beforeEach(async () => {
    projection = {
      project: vi.fn().mockResolvedValue(undefined),
      deactivate: vi.fn().mockResolvedValue(undefined),
    };

    moduleRef = await Test.createTestingModule({
      imports: [DiscoveryModule],
      providers: [
        KeyedHandlerRegistry,
        BusinessPartnerPortalBusinessPartnerProjectorAdapter,
        { provide: BusinessPartnerPortalSapSupplierProjectionService, useValue: projection },
      ],
    }).compile();
    // Triggers the discovery scan of the registry that SapSyncWorker dispatches through.
    await moduleRef.init();

    adapter = moduleRef.get(BusinessPartnerPortalBusinessPartnerProjectorAdapter);
  });

  it.each([BP_CREATED, BP_CHANGED, BP_DELETED])(
    'is discovered by the handler registry under %s',
    (type) => {
      const resolved = moduleRef.get(KeyedHandlerRegistry).resolveAll(type);

      expect(resolved).toEqual([adapter]);
    },
  );

  it('declares the three BusinessPartner event types', () => {
    expect(adapter.handles).toEqual([BP_CREATED, BP_CHANGED, BP_DELETED]);
  });

  describe('fetchSpec', () => {
    it('fetches the business partner with every navigation the projection reads', () => {
      expect(adapter.fetchSpec(event(BP_CHANGED))).toEqual({
        service: 'API_BUSINESS_PARTNER',
        entitySet: 'A_BusinessPartner',
        key: { BusinessPartner: '1000667' },
        expand: [
          'to_BusinessPartnerTax',
          'to_BusinessPartnerAddress/to_AddressUsage',
          'to_Supplier/to_SupplierCompany',
        ],
        odataVersion: 'v2',
      });
    });

    it('throws instead of building a key from a BusinessPartner that is not a string or number', () => {
      expect(() =>
        adapter.fetchSpec(event(BP_CREATED, { BusinessPartner: { nested: true } })),
      ).toThrow(/BusinessPartner/);
    });
  });

  it('projects the fetched payload through the projection service', async () => {
    const raw = { BusinessPartner: '1000667' };

    await adapter.project(raw, event(BP_CHANGED));

    expect(projection.project).toHaveBeenCalledWith(raw);
  });

  it('lets a projection failure reach the sync worker', async () => {
    projection.project.mockRejectedValue(new Error('boom'));

    await expect(adapter.project({}, event(BP_CHANGED))).rejects.toThrow('boom');
  });

  it('deactivates the supplier when SAP deletes the business partner', async () => {
    await adapter.remove('1000667', event(BP_DELETED));

    expect(projection.deactivate).toHaveBeenCalledWith('1000667');
  });
});
