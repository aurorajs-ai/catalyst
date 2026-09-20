/**
 * TDD — Phase W2
 *
 * Tests SapSyncErrorService.record() directly via TestingModule.
 * SapSyncErrorService has no decorators on its methods, so the
 * decorator-fires-in-TestingModule gotcha does NOT apply here.
 *
 * Strategy: provide a mock SapIntegrationCreateSapSyncErrorService and
 * assert that record() maps its input to the expected create payload,
 * and that a create service failure is logged and swallowed.
 */
import {
  SapIntegrationSapSyncErrorSourceEnum,
  SapIntegrationSapSyncErrorStageEnum,
} from '@api/graphql.js';
import { SapIntegrationCreateSapSyncErrorService } from '@app/sap-integration/sap-sync-error/index.js';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { SapSyncErrorService } from './sap-sync-error.service.js';

// ─── Suite ───────────────────────────────────────────────────────────────────

describe('SapSyncErrorService', () => {
  let service: SapSyncErrorService;
  let createService: { main: Mock };

  beforeEach(async () => {
    createService = { main: vi.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SapSyncErrorService,
        { provide: SapIntegrationCreateSapSyncErrorService, useValue: createService },
      ],
    }).compile();

    service = module.get(SapSyncErrorService);
  });

  afterEach(() => vi.clearAllMocks());

  // ─── record() — happy path ─────────────────────────────────────────────────

  describe('record()', () => {
    it('calls createService.main with all mapped fields including a generated id and occurredAt', async () => {
      await service.record({
        source: SapIntegrationSapSyncErrorSourceEnum.EVENT_MESH,
        entityType: 'sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1',
        stage: SapIntegrationSapSyncErrorStageEnum.PROJECT,
        errorMessage: 'Sequelize unique constraint violation',
        entityKey: '1000667',
        payload: { BusinessPartner: '1000667' },
        eventId: 'evt-abc-123',
        connectionId: 'conn-uuid-xyz',
      });

      expect(createService.main).toHaveBeenCalledTimes(1);
      const call = createService.main.mock.calls[0][0];

      // id must be a UUID string (non-empty)
      expect(typeof call.id).toBe('string');
      expect(call.id.length).toBeGreaterThan(0);

      // occurredAt must be an ISO-8601 string
      expect(typeof call.occurredAt).toBe('string');
      expect(new Date(call.occurredAt).getTime()).not.toBeNaN();

      // fields mapped from input
      expect(call.source).toBe(SapIntegrationSapSyncErrorSourceEnum.EVENT_MESH);
      expect(call.entityType).toBe('sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1');
      expect(call.stage).toBe(SapIntegrationSapSyncErrorStageEnum.PROJECT);
      expect(call.errorMessage).toBe('Sequelize unique constraint violation');
      expect(call.entityKey).toBe('1000667');
      expect(call.payload).toEqual({ BusinessPartner: '1000667' });
      expect(call.eventId).toBe('evt-abc-123');
      expect(call.connectionId).toBe('conn-uuid-xyz');
    });

    it('defaults nullable fields to null when omitted from input', async () => {
      await service.record({
        source: SapIntegrationSapSyncErrorSourceEnum.POLLING,
        entityType: 'BusinessPartner',
        stage: SapIntegrationSapSyncErrorStageEnum.FETCH,
        errorMessage: 'SAP OData timeout',
      });

      const call = createService.main.mock.calls[0][0];
      expect(call.entityKey).toBeNull();
      expect(call.payload).toBeNull();
      expect(call.eventId).toBeNull();
      expect(call.connectionId).toBeNull();
    });

    it('returns void (resolves) without throwing when createService throws', async () => {
      createService.main.mockRejectedValue(new Error('DB connection lost'));

      await expect(
        service.record({
          source: SapIntegrationSapSyncErrorSourceEnum.EVENT_MESH,
          entityType: 'sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1',
          stage: SapIntegrationSapSyncErrorStageEnum.FETCH,
          errorMessage: 'SAP 429 throttle',
        }),
      ).resolves.toBeUndefined();
    });

    it('does NOT re-throw when createService throws (log-and-swallow discipline)', async () => {
      createService.main.mockRejectedValue(new Error('Unexpected Sequelize error'));

      // Must not reject — observability infra must never break the worker
      await expect(
        service.record({
          source: SapIntegrationSapSyncErrorSourceEnum.EVENT_MESH,
          entityType: 'sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1',
          stage: SapIntegrationSapSyncErrorStageEnum.PROJECT,
          errorMessage: 'some error',
        }),
      ).resolves.not.toThrow();
    });

    it('truncates errorMessage to 4096 characters when it exceeds the limit', async () => {
      const longMessage = 'x'.repeat(5000);

      await service.record({
        source: SapIntegrationSapSyncErrorSourceEnum.EVENT_MESH,
        entityType: 'sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1',
        stage: SapIntegrationSapSyncErrorStageEnum.PROJECT,
        errorMessage: longMessage,
      });

      const call = createService.main.mock.calls[0][0];
      // Truncation MUST slice to exactly 4096 — if removed, this assertion fails
      // because the service would pass the full 5000-char string.
      expect(call.errorMessage).toHaveLength(4096);
      expect(call.errorMessage).toBe('x'.repeat(4096));
    });
  });
});
