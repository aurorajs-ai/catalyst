// SYNTHESIZED — first test for SyncStateService. Reconcile when the project gains
// a broader test baseline. Anchored on the catalyst-backend-testing skill template
// and the EventLogService spec (same BC, same query-shape bug family).
//
// F3 Drizzle cutover: the canonical Aurora Query DSL leaf form is a plain string
// operator key — `{ entityType: { eq: value } }` — NOT a computed-key bracket
// (`{ entityType: { [Operator.eq]: value } }`). QueryDslValidator's
// default-deny whitelist rejects the bracketed/legacy shape at runtime.
import type { Mock } from 'vitest';
import {
  SapIntegrationCreateSapSyncStateService,
  SapIntegrationFindSapSyncStateService,
  SapIntegrationUpdateSapSyncStateByIdService,
} from '@app/sap-integration/sap-sync-state/index.js';
import { QueryDslValidator } from '@aurorajs.dev/core-back';
import { Test, TestingModule } from '@nestjs/testing';
import { SyncStateService } from './sync-state.service.js';

// ─── Fixtures ────────────────────────────────────────────────────────────────

const EXISTING_ROW = {
  id: 'sync-uuid-001',
  entityType: 'BusinessPartner',
  connectionId: 'conn-uuid-123',
  processedCount: 4,
  failedCount: 1,
  lastSyncAt: '2026-06-01T00:00:00.000Z',
};

describe('SyncStateService', () => {
  let service: SyncStateService;
  let findService: { main: Mock };
  let createService: { main: Mock };
  let updateByIdService: { main: Mock };

  beforeEach(async () => {
    findService = { main: vi.fn() };
    createService = { main: vi.fn().mockResolvedValue(undefined) };
    updateByIdService = { main: vi.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SyncStateService,
        { provide: SapIntegrationFindSapSyncStateService, useValue: findService },
        { provide: SapIntegrationCreateSapSyncStateService, useValue: createService },
        { provide: SapIntegrationUpdateSapSyncStateByIdService, useValue: updateByIdService },
      ],
    }).compile();

    service = module.get(SyncStateService);
  });

  afterEach(() => vi.clearAllMocks());

  describe('updateSyncState() — query shape', () => {
    it('calls findService.main with the canonical Aurora Query DSL leaf shape when connectionId is provided', async () => {
      findService.main.mockResolvedValue(EXISTING_ROW);

      await service.updateSyncState('conn-uuid-123', 'BusinessPartner', true);

      // CRITICAL regression guard: a computed-key bracket (`[Operator.eq]` → '[eq]')
      // produces a DIFFERENT object key than the canonical plain string `eq` and
      // is rejected by QueryDslValidator's default-deny whitelist.
      expect(findService.main).toHaveBeenCalledWith({
        where: {
          entityType: { eq: 'BusinessPartner' },
          connectionId: { eq: 'conn-uuid-123' },
        },
      });

      // ANTI-THEATER: feed the exact shape through the REAL validator.
      const [calledWith] = findService.main.mock.calls[0];
      expect(() => QueryDslValidator.validate(calledWith)).not.toThrow();
    });

    it('omits the connectionId clause entirely when connectionId is null (still canonical shape)', async () => {
      findService.main.mockResolvedValue(EXISTING_ROW);

      await service.updateSyncState(null, 'BusinessPartner', true);

      expect(findService.main).toHaveBeenCalledWith({
        where: { entityType: { eq: 'BusinessPartner' } },
      });

      const [calledWith] = findService.main.mock.calls[0];
      expect(() => QueryDslValidator.validate(calledWith)).not.toThrow();
    });
  });

  describe('updateSyncState() — increment behaviour', () => {
    it('increments processedCount and sets lastSyncAt on success when the row exists', async () => {
      findService.main.mockResolvedValue(EXISTING_ROW);

      await service.updateSyncState('conn-uuid-123', 'BusinessPartner', true);

      const updateCall = updateByIdService.main.mock.calls[0][0];
      expect(updateCall.id).toBe(EXISTING_ROW.id);
      expect(updateCall.processedCount).toBe(EXISTING_ROW.processedCount + 1);
      expect(updateCall.lastSyncAt).toBeDefined();
      expect(createService.main).not.toHaveBeenCalled();
    });

    it('increments failedCount (not processedCount) on failure when the row exists', async () => {
      findService.main.mockResolvedValue(EXISTING_ROW);

      await service.updateSyncState('conn-uuid-123', 'BusinessPartner', false);

      const updateCall = updateByIdService.main.mock.calls[0][0];
      expect(updateCall.id).toBe(EXISTING_ROW.id);
      expect(updateCall.failedCount).toBe(EXISTING_ROW.failedCount + 1);
      expect(updateCall.processedCount).toBeUndefined();
      expect(createService.main).not.toHaveBeenCalled();
    });

    it('creates a new row when none exists yet, with processedCount=1 on success', async () => {
      findService.main.mockResolvedValue(null);

      await service.updateSyncState('conn-uuid-999', 'BusinessPartner', true);

      expect(updateByIdService.main).not.toHaveBeenCalled();
      const createCall = createService.main.mock.calls[0][0];
      expect(createCall.entityType).toBe('BusinessPartner');
      expect(createCall.connectionId).toBe('conn-uuid-999');
      expect(createCall.processedCount).toBe(1);
      expect(createCall.failedCount).toBe(0);
      expect(createCall.lastSyncAt).not.toBeNull();
    });

    it('creates a new row when none exists yet, with failedCount=1 on failure', async () => {
      findService.main.mockResolvedValue(null);

      await service.updateSyncState('conn-uuid-999', 'BusinessPartner', false);

      const createCall = createService.main.mock.calls[0][0];
      expect(createCall.processedCount).toBe(0);
      expect(createCall.failedCount).toBe(1);
      expect(createCall.lastSyncAt).toBeNull();
    });
  });

  describe('updateSyncState() — error containment', () => {
    it('swallows errors from findService without throwing (observability must not retry the job)', async () => {
      findService.main.mockRejectedValue(new Error('db down'));

      await expect(
        service.updateSyncState('conn-uuid-123', 'BusinessPartner', true),
      ).resolves.toBeUndefined();
    });
  });
});
