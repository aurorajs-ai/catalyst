import {
  PartnerCreatePartnerReplicaService,
  PartnerFindPartnerReplicaService,
  PartnerUpdatePartnerReplicaByIdService,
  PartnerUpdatePartnerReplicasService,
} from '@app/partner/partner-replica/index.js';
import { QueryDslValidator } from '@aurorajs.dev/core-back';
import { SapEvent } from '@bridges/sap-integration/sap-event/index.js';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { BusinessPartnerProjectorAdapter } from './business-partner-projector.adapter.js';

// ─── Fixtures ────────────────────────────────────────────────────────────────

const CREATED_EVENT: SapEvent = {
  id: 'evt-0001',
  type: 'sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1',
  time: '2026-06-22T10:00:00Z',
  source: '/sap/bc/apc/sap/ems_bus',
  data: { BusinessPartner: '1000667' },
};

const CHANGED_EVENT: SapEvent = {
  id: 'evt-0002',
  type: 'sap.s4.beh.businesspartner.v1.BusinessPartner.Changed.v1',
  time: '2026-06-22T11:00:00Z',
  source: '/sap/bc/apc/sap/ems_bus',
  data: { BusinessPartner: '1000667' },
};

const DELETED_EVENT: SapEvent = {
  id: 'evt-0003',
  type: 'sap.s4.beh.businesspartner.v1.BusinessPartner.Deleted.v1',
  time: '2026-06-22T12:00:00Z',
  source: '/sap/bc/apc/sap/ems_bus',
  data: { BusinessPartner: '1000667' },
};

/** A valid OData A_BusinessPartner response payload. */
const buildValidRaw = (overrides: Record<string, unknown> = {}): unknown => ({
  BusinessPartner: '1000667',
  BusinessPartnerFullName: 'ACME Corporation',
  BusinessPartnerIsBlocked: false,
  IsMarkedForArchiving: false,
  to_BusinessPartnerAddress: {
    results: [
      {
        BusinessPartner: '1000667',
        AddressID: '28600',
        CityName: 'Berlin',
        Country: 'DE',
      },
    ],
  },
  to_BusinessPartnerRole: {
    results: [],
  },
  ...overrides,
});

/** A pre-existing PartnerReplica row returned by the find service. */
const EXISTING_REPLICA = {
  id: 'existing-uuid-001',
  businessPartner: '1000667',
  name: 'Old Name',
  active: true,
  addressCity: 'Hamburg',
  addressCountry: 'DE',
  syncedAt: '2026-06-01T00:00:00Z',
};

// ─── Test suite ──────────────────────────────────────────────────────────────

describe('BusinessPartnerProjectorAdapter', () => {
  let adapter: BusinessPartnerProjectorAdapter;
  let findService: { main: Mock };
  let createService: { main: Mock };
  let updateByIdService: { main: Mock };
  let updateService: { main: Mock };

  beforeEach(async () => {
    findService = { main: vi.fn().mockResolvedValue(null) }; // default: row does not exist
    createService = { main: vi.fn().mockResolvedValue(undefined) };
    updateByIdService = { main: vi.fn().mockResolvedValue(undefined) };
    updateService = { main: vi.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BusinessPartnerProjectorAdapter,
        { provide: PartnerFindPartnerReplicaService, useValue: findService },
        { provide: PartnerCreatePartnerReplicaService, useValue: createService },
        { provide: PartnerUpdatePartnerReplicaByIdService, useValue: updateByIdService },
        { provide: PartnerUpdatePartnerReplicasService, useValue: updateService },
      ],
    }).compile();

    adapter = module.get(BusinessPartnerProjectorAdapter);
  });

  afterEach(() => vi.clearAllMocks());

  // ─── handles declaration ──────────────────────────────────────────────────

  describe('handles', () => {
    it('declares exactly the three BusinessPartner event types', () => {
      expect(adapter.handles).toEqual([
        'sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1',
        'sap.s4.beh.businesspartner.v1.BusinessPartner.Changed.v1',
        'sap.s4.beh.businesspartner.v1.BusinessPartner.Deleted.v1',
      ]);
    });
  });

  // ─── fetchSpec ────────────────────────────────────────────────────────────

  describe('fetchSpec()', () => {
    it('returns the OData spec for API_BUSINESS_PARTNER pointing at A_BusinessPartner', () => {
      const spec = adapter.fetchSpec(CREATED_EVENT);

      expect(spec.service).toBe('API_BUSINESS_PARTNER');
      expect(spec.entitySet).toBe('A_BusinessPartner');
      expect(spec.key).toEqual({ BusinessPartner: '1000667' });
      expect(spec.expand).toContain('to_BusinessPartnerAddress');
      expect(spec.expand).toContain('to_BusinessPartnerRole');
      expect(spec.odataVersion).toBe('v2');
    });

    it('does NOT make any DB call', () => {
      adapter.fetchSpec(CHANGED_EVENT);
      expect(findService.main).not.toHaveBeenCalled();
      expect(createService.main).not.toHaveBeenCalled();
      expect(updateByIdService.main).not.toHaveBeenCalled();
    });

    it('throws instead of building a key from a non-string BusinessPartner field', () => {
      const malformedEvent = { ...CREATED_EVENT, data: { BusinessPartner: { nested: true } } };
      expect(() => adapter.fetchSpec(malformedEvent as typeof CREATED_EVENT)).toThrow(
        /BusinessPartner/,
      );
    });

    it("coerces a numeric BusinessPartner key to a string, matching origin/main's String(value)", () => {
      const numericEvent = { ...CREATED_EVENT, data: { BusinessPartner: 1000667 } };

      const spec = adapter.fetchSpec(numericEvent as unknown as typeof CREATED_EVENT);

      expect(spec.key).toEqual({ BusinessPartner: '1000667' });
    });
  });

  // ─── project() — INSERT path (row does not exist) ────────────────────────

  describe('project() — INSERT path (findService returns null)', () => {
    it('calls findService with the canonical Aurora Query DSL leaf shape ({ eq: value }) on businessPartner before any write', async () => {
      findService.main.mockResolvedValue(null);

      await adapter.project(buildValidRaw(), CREATED_EVENT);

      expect(findService.main).toHaveBeenCalledWith({
        where: { businessPartner: { eq: '1000667' } },
      });

      // ANTI-THEATER: feed the exact shape through the REAL validator — a mock-shape
      // assertion alone would happily pass even against the legacy/broken shape.
      const [calledWith] = findService.main.mock.calls[0];
      expect(() => QueryDslValidator.validate(calledWith)).not.toThrow();
    });

    it('calls createService (not updateByIdService) when the row does not exist', async () => {
      findService.main.mockResolvedValue(null);

      await adapter.project(buildValidRaw(), CREATED_EVENT);

      expect(createService.main).toHaveBeenCalledTimes(1);
      expect(updateByIdService.main).not.toHaveBeenCalled();
    });

    it('creates with a fresh uuid id and the correct field mapping', async () => {
      findService.main.mockResolvedValue(null);

      await adapter.project(buildValidRaw(), CREATED_EVENT);

      const createArg = createService.main.mock.calls[0][0];
      expect(createArg.businessPartner).toBe('1000667');
      expect(createArg.name).toBe('ACME Corporation');
      expect(createArg.active).toBe(true);
      expect(createArg.addressCity).toBe('Berlin');
      expect(createArg.addressCountry).toBe('DE');
      expect(typeof createArg.id).toBe('string');
      expect(createArg.id.length).toBeGreaterThan(0);
    });

    it('maps active = !BusinessPartnerIsBlocked && !IsMarkedForArchiving', async () => {
      findService.main.mockResolvedValue(null);

      await adapter.project(buildValidRaw(), CREATED_EVENT);

      expect(createService.main.mock.calls[0][0].active).toBe(true);
    });

    it('sets active=false when BusinessPartnerIsBlocked=true', async () => {
      findService.main.mockResolvedValue(null);

      await adapter.project(
        buildValidRaw({ BusinessPartnerIsBlocked: true, IsMarkedForArchiving: false }),
        CHANGED_EVENT,
      );

      expect(createService.main.mock.calls[0][0].active).toBe(false);
    });

    it('sets active=false when IsMarkedForArchiving=true', async () => {
      findService.main.mockResolvedValue(null);

      await adapter.project(
        buildValidRaw({ BusinessPartnerIsBlocked: false, IsMarkedForArchiving: true }),
        CHANGED_EVENT,
      );

      expect(createService.main.mock.calls[0][0].active).toBe(false);
    });

    it('sets addressCity/addressCountry to null when to_BusinessPartnerAddress is absent', async () => {
      findService.main.mockResolvedValue(null);
      const rawWithoutAddress = buildValidRaw({ to_BusinessPartnerAddress: undefined });

      await adapter.project(rawWithoutAddress, CREATED_EVENT);

      const createArg = createService.main.mock.calls[0][0];
      expect(createArg.addressCity).toBeNull();
      expect(createArg.addressCountry).toBeNull();
    });

    it('sets addressCity/addressCountry to null when to_BusinessPartnerAddress.results is empty', async () => {
      findService.main.mockResolvedValue(null);
      const rawNoResults = buildValidRaw({ to_BusinessPartnerAddress: { results: [] } });

      await adapter.project(rawNoResults, CREATED_EVENT);

      const createArg = createService.main.mock.calls[0][0];
      expect(createArg.addressCity).toBeNull();
      expect(createArg.addressCountry).toBeNull();
    });

    it('sets a syncedAt timestamp', async () => {
      findService.main.mockResolvedValue(null);

      await adapter.project(buildValidRaw(), CREATED_EVENT);

      expect(createService.main.mock.calls[0][0].syncedAt).toBeDefined();
    });
  });

  // ─── project() — UPDATE path (row already exists) ────────────────────────

  describe('project() — UPDATE path (findService returns existing row)', () => {
    it('calls updateByIdService (not createService) when the row already exists', async () => {
      findService.main.mockResolvedValue(EXISTING_REPLICA);

      await adapter.project(buildValidRaw(), CHANGED_EVENT);

      expect(updateByIdService.main).toHaveBeenCalledTimes(1);
      expect(createService.main).not.toHaveBeenCalled();
    });

    it('reuses the existing row id — never generates a new uuid on update', async () => {
      findService.main.mockResolvedValue(EXISTING_REPLICA);

      await adapter.project(buildValidRaw(), CHANGED_EVENT);

      const updateArg = updateByIdService.main.mock.calls[0][0];
      expect(updateArg.id).toBe(EXISTING_REPLICA.id);
    });

    it('updates all fields from the SAP payload', async () => {
      findService.main.mockResolvedValue(EXISTING_REPLICA);

      await adapter.project(buildValidRaw(), CHANGED_EVENT);

      const updateArg = updateByIdService.main.mock.calls[0][0];
      expect(updateArg.name).toBe('ACME Corporation');
      expect(updateArg.active).toBe(true);
      expect(updateArg.addressCity).toBe('Berlin');
      expect(updateArg.addressCountry).toBe('DE');
    });
  });

  // ─── project() — idempotency (D3) ────────────────────────────────────────

  describe('project() — idempotency (D3)', () => {
    it('second call routes to UPDATE (not a second CREATE) when the row exists after the first call', async () => {
      // First call: row does not exist → CREATE path
      findService.main.mockResolvedValueOnce(null);
      await adapter.project(buildValidRaw(), CREATED_EVENT);

      expect(createService.main).toHaveBeenCalledTimes(1);
      expect(updateByIdService.main).toHaveBeenCalledTimes(0);

      vi.clearAllMocks();

      // Second call: row now exists (simulates a retry after successful first insert)
      findService.main.mockResolvedValueOnce(EXISTING_REPLICA);
      await adapter.project(buildValidRaw(), CREATED_EVENT);

      // Must UPDATE, not INSERT — proves no unique-constraint violation on retry
      expect(updateByIdService.main).toHaveBeenCalledTimes(1);
      expect(createService.main).toHaveBeenCalledTimes(0);
    });

    it('UPDATE path always reuses the existing id — no new uuid generated', async () => {
      findService.main.mockResolvedValue(EXISTING_REPLICA);

      await adapter.project(buildValidRaw(), CREATED_EVENT);
      await adapter.project(buildValidRaw(), CREATED_EVENT);

      const firstUpdateId = updateByIdService.main.mock.calls[0][0].id;
      const secondUpdateId = updateByIdService.main.mock.calls[1][0].id;
      expect(firstUpdateId).toBe(EXISTING_REPLICA.id);
      expect(secondUpdateId).toBe(EXISTING_REPLICA.id);
    });
  });

  // ─── project() — ACL validation (HR-ACL-001) ─────────────────────────────

  describe('project() — runtime validation (HR-ACL-001: no double-cast)', () => {
    it('throws a validation error when BusinessPartner key is missing, BEFORE calling any service', async () => {
      const rawMissingKey = buildValidRaw({ BusinessPartner: undefined });

      await expect(adapter.project(rawMissingKey, CREATED_EVENT)).rejects.toThrow();

      expect(findService.main).not.toHaveBeenCalled();
      expect(createService.main).not.toHaveBeenCalled();
      expect(updateByIdService.main).not.toHaveBeenCalled();
    });

    it('throws a validation error when raw is not an object', async () => {
      await expect(adapter.project('not-an-object', CREATED_EVENT)).rejects.toThrow();

      expect(findService.main).not.toHaveBeenCalled();
    });

    it('throws a validation error when raw is null', async () => {
      await expect(adapter.project(null, CREATED_EVENT)).rejects.toThrow();

      expect(findService.main).not.toHaveBeenCalled();
    });
  });

  // ─── remove() — mark-inactive policy (D9) ────────────────────────────────

  describe('remove() — mark-inactive policy', () => {
    it('calls update service with active=false for the given businessPartner key using the canonical Aurora Query DSL', async () => {
      await adapter.remove('1000667', DELETED_EVENT);

      expect(updateService.main).toHaveBeenCalledTimes(1);
      const updatePayload = updateService.main.mock.calls[0][0];
      expect(updatePayload.active).toBe(false);

      const queryStatement = updateService.main.mock.calls[0][1];
      expect(queryStatement).toEqual({ where: { businessPartner: { eq: '1000667' } } });

      // ANTI-THEATER: feed the exact shape through the REAL validator.
      expect(() => QueryDslValidator.validate(queryStatement)).not.toThrow();
    });

    it('does NOT call createService or updateByIdService on remove()', async () => {
      await adapter.remove('1000667', DELETED_EVENT);

      expect(createService.main).not.toHaveBeenCalled();
      expect(updateByIdService.main).not.toHaveBeenCalled();
    });

    it('does NOT perform any OData call (only local DB mutation)', async () => {
      await adapter.remove('1000667', DELETED_EVENT);

      expect(createService.main).not.toHaveBeenCalled();
      expect(updateByIdService.main).not.toHaveBeenCalled();
      expect(updateService.main).toHaveBeenCalledTimes(1);
    });
  });
});
