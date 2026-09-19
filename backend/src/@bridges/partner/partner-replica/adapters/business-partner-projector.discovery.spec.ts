/**
 * DI-discovery smoke test for BusinessPartnerProjectorAdapter.
 *
 * Core claim (D5): the KeyedHandlerRegistry discovers @Handler-decorated
 * providers at bootstrap via DiscoveryService, so SapSyncWorker can call
 * resolveAll('sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1')
 * and get back the real projector instance.
 *
 * This test wires the REAL adapter with mocked injected services in a
 * TestingModule that includes DiscoveryModule + KeyedHandlerRegistry.
 * It calls moduleRef.init() to trigger OnModuleInit and asserts that all
 * three BP event keys resolve to the exact same adapter instance.
 *
 * No Redis, no Postgres, no SOPS — purely in-process DI graph.
 */
import {
  PartnerCreatePartnerReplicaService,
  PartnerFindPartnerReplicaService,
  PartnerUpdatePartnerReplicaByIdService,
  PartnerUpdatePartnerReplicasService,
} from '@app/partner/partner-replica/index.js';
import { KeyedHandlerRegistry } from '@aurora/modules/handler-registry/index.js';
import { DiscoveryModule } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import { BusinessPartnerProjectorAdapter } from './business-partner-projector.adapter.js';

// ─── SAP BusinessPartner event type keys (must match @Handler declaration) ────

const BP_CREATED = 'sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1';
const BP_CHANGED = 'sap.s4.beh.businesspartner.v1.BusinessPartner.Changed.v1';
const BP_DELETED = 'sap.s4.beh.businesspartner.v1.BusinessPartner.Deleted.v1';

// ─── Suite ────────────────────────────────────────────────────────────────────

describe('BusinessPartnerProjectorAdapter — DI registry discovery', () => {
  let moduleRef: TestingModule;
  let registry: KeyedHandlerRegistry;
  let adapter: BusinessPartnerProjectorAdapter;

  beforeEach(async () => {
    const findMock = { main: vi.fn().mockResolvedValue(null) };
    const createMock = { main: vi.fn().mockResolvedValue(undefined) };
    const updateByIdMock = { main: vi.fn().mockResolvedValue(undefined) };
    const updateMock = { main: vi.fn().mockResolvedValue(undefined) };

    moduleRef = await Test.createTestingModule({
      imports: [DiscoveryModule],
      providers: [
        KeyedHandlerRegistry,
        BusinessPartnerProjectorAdapter,
        { provide: PartnerFindPartnerReplicaService, useValue: findMock },
        { provide: PartnerCreatePartnerReplicaService, useValue: createMock },
        { provide: PartnerUpdatePartnerReplicaByIdService, useValue: updateByIdMock },
        { provide: PartnerUpdatePartnerReplicasService, useValue: updateMock },
      ],
    }).compile();

    // init() triggers OnModuleInit on KeyedHandlerRegistry → discovery scan runs
    await moduleRef.init();

    registry = moduleRef.get(KeyedHandlerRegistry);
    adapter = moduleRef.get(BusinessPartnerProjectorAdapter);
  });

  // ─── Discovery: Created key ────────────────────────────────────────────────

  it('resolves the adapter instance under the Created event key', () => {
    const result = registry.resolveAll(BP_CREATED);

    expect(result).toHaveLength(1);
    expect(result[0]).toBe(adapter);
  });

  // ─── Discovery: Changed key ────────────────────────────────────────────────

  it('resolves the adapter instance under the Changed event key', () => {
    const result = registry.resolveAll(BP_CHANGED);

    expect(result).toHaveLength(1);
    expect(result[0]).toBe(adapter);
  });

  // ─── Discovery: Deleted key ────────────────────────────────────────────────

  it('resolves the adapter instance under the Deleted event key', () => {
    const result = registry.resolveAll(BP_DELETED);

    expect(result).toHaveLength(1);
    expect(result[0]).toBe(adapter);
  });

  // ─── Discovery: all three keys resolve to the SAME instance ───────────────

  it('all three keys resolve to the exact same adapter instance (no duplicate registrations)', () => {
    const fromCreated = registry.resolveAll(BP_CREATED);
    const fromChanged = registry.resolveAll(BP_CHANGED);
    const fromDeleted = registry.resolveAll(BP_DELETED);

    // Referential equality — the registry returns the DI-managed singleton
    expect(fromCreated[0]).toBe(fromChanged[0]);
    expect(fromChanged[0]).toBe(fromDeleted[0]);
  });

  // ─── Discovery: unknown key returns empty array without throwing ───────────

  it('resolveAll returns [] for an unknown key without throwing', () => {
    expect(() => registry.resolveAll('sap.s4.beh.unknown.v1')).not.toThrow();
    expect(registry.resolveAll('sap.s4.beh.unknown.v1')).toEqual([]);
  });
});
