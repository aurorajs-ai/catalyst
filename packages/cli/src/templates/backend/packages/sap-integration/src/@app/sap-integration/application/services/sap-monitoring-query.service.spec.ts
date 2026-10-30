import { SapIntegrationSapEventLogStatusEnum } from '@api/graphql.js';
import { SapIntegrationPaginateSapEventLogsService } from '@app/sap-integration/sap-event-log/index.js';
import { SapIntegrationPaginateSapSyncStatesService } from '@app/sap-integration/sap-sync-state/index.js';
import { QueryDslValidator } from '@aurorajs.dev/core-back';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { SapMonitoringQueryService } from './sap-monitoring-query.service.js';

describe('SapMonitoringQueryService', () => {
  let service: SapMonitoringQueryService;
  let paginateEventLogs: { main: Mock };
  let paginateSyncStates: { main: Mock };

  const emptyPagination = { total: 0, count: 0, rows: [] };

  beforeEach(async () => {
    paginateEventLogs = { main: vi.fn().mockResolvedValue(emptyPagination) };
    paginateSyncStates = { main: vi.fn().mockResolvedValue(emptyPagination) };

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        SapMonitoringQueryService,
        { provide: SapIntegrationPaginateSapEventLogsService, useValue: paginateEventLogs },
        { provide: SapIntegrationPaginateSapSyncStatesService, useValue: paginateSyncStates },
      ],
    }).compile();

    service = moduleRef.get(SapMonitoringQueryService);
  });

  afterEach(() => vi.clearAllMocks());

  // ── eventLogsFilter ──────────────────────────────────────────────────────────

  describe('eventLogsFilter()', () => {
    it('passes no where clause when called with no filters', async () => {
      await service.eventLogsFilter({});

      expect(paginateEventLogs.main).toHaveBeenCalledTimes(1);
      const [queryStatement] = paginateEventLogs.main.mock.calls[0];
      expect(queryStatement.where).toBeUndefined();
    });

    it('builds status=DEAD_LETTERED filter with the canonical eq operator', async () => {
      await service.eventLogsFilter({ status: SapIntegrationSapEventLogStatusEnum.DEAD_LETTERED });

      expect(paginateEventLogs.main).toHaveBeenCalledTimes(1);
      const [queryStatement] = paginateEventLogs.main.mock.calls[0];
      expect(queryStatement.where).toEqual(
        expect.objectContaining({
          status: { eq: SapIntegrationSapEventLogStatusEnum.DEAD_LETTERED },
        }),
      );
      expect(() => QueryDslValidator.validate(queryStatement)).not.toThrow();
    });

    it('builds type filter with the canonical eq operator for exact match', async () => {
      const eventType = 'sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1';
      await service.eventLogsFilter({ type: eventType });

      const [queryStatement] = paginateEventLogs.main.mock.calls[0];
      expect(queryStatement.where).toEqual(
        expect.objectContaining({
          type: { eq: eventType },
        }),
      );
      expect(() => QueryDslValidator.validate(queryStatement)).not.toThrow();
    });

    it('builds connectionId filter with the canonical eq operator', async () => {
      const connectionId = 'conn-uuid-123';
      await service.eventLogsFilter({ connectionId });

      const [queryStatement] = paginateEventLogs.main.mock.calls[0];
      expect(queryStatement.where).toEqual(
        expect.objectContaining({
          connectionId: { eq: connectionId },
        }),
      );
      expect(() => QueryDslValidator.validate(queryStatement)).not.toThrow();
    });

    it('builds time range filter with the canonical gte and lte operators when both bounds provided', async () => {
      const timeFrom = '2026-06-01T00:00:00.000Z';
      const timeTo = '2026-06-30T23:59:59.999Z';
      await service.eventLogsFilter({ timeFrom, timeTo });

      const [queryStatement] = paginateEventLogs.main.mock.calls[0];
      expect(queryStatement.where).toEqual(
        expect.objectContaining({
          time: { gte: timeFrom, lte: timeTo },
        }),
      );
      expect(() => QueryDslValidator.validate(queryStatement)).not.toThrow();
    });

    it('builds time range with only gte when timeFrom is provided alone', async () => {
      const timeFrom = '2026-06-01T00:00:00.000Z';
      await service.eventLogsFilter({ timeFrom });

      const [queryStatement] = paginateEventLogs.main.mock.calls[0];
      expect(queryStatement.where).toEqual(
        expect.objectContaining({
          time: { gte: timeFrom },
        }),
      );
      expect(() => QueryDslValidator.validate(queryStatement)).not.toThrow();
    });

    it('builds time range with only lte when timeTo is provided alone', async () => {
      const timeTo = '2026-06-30T23:59:59.999Z';
      await service.eventLogsFilter({ timeTo });

      const [queryStatement] = paginateEventLogs.main.mock.calls[0];
      expect(queryStatement.where).toEqual(
        expect.objectContaining({
          time: { lte: timeTo },
        }),
      );
      expect(() => QueryDslValidator.validate(queryStatement)).not.toThrow();
    });

    it('combines multiple filters in a single where clause', async () => {
      const connectionId = 'conn-uuid-456';
      const timeFrom = '2026-06-01T00:00:00.000Z';
      await service.eventLogsFilter({
        status: SapIntegrationSapEventLogStatusEnum.DEAD_LETTERED,
        connectionId,
        timeFrom,
      });

      const [queryStatement] = paginateEventLogs.main.mock.calls[0];
      expect(queryStatement.where).toEqual(
        expect.objectContaining({
          status: { eq: SapIntegrationSapEventLogStatusEnum.DEAD_LETTERED },
          connectionId: { eq: connectionId },
          time: { gte: timeFrom },
        }),
      );
      expect(() => QueryDslValidator.validate(queryStatement)).not.toThrow();
    });

    it('returns the pagination result from the delegate paginate service', async () => {
      const mockResult = { total: 2, count: 2, rows: [{ id: 'a' }, { id: 'b' }] };
      paginateEventLogs.main.mockResolvedValue(mockResult);

      const result = await service.eventLogsFilter({});

      expect(result).toBe(mockResult);
    });
  });

  // ── syncStates ───────────────────────────────────────────────────────────────

  describe('syncStates()', () => {
    it('passes no where clause when called with no filters', async () => {
      await service.syncStates({});

      expect(paginateSyncStates.main).toHaveBeenCalledTimes(1);
      const [queryStatement] = paginateSyncStates.main.mock.calls[0];
      expect(queryStatement.where).toBeUndefined();
    });

    it('builds connectionId filter with the canonical eq operator', async () => {
      const connectionId = 'conn-uuid-789';
      await service.syncStates({ connectionId });

      const [queryStatement] = paginateSyncStates.main.mock.calls[0];
      expect(queryStatement.where).toEqual(
        expect.objectContaining({
          connectionId: { eq: connectionId },
        }),
      );
      expect(() => QueryDslValidator.validate(queryStatement)).not.toThrow();
    });

    it('builds entityType filter with the canonical eq operator', async () => {
      const entityType = 'BusinessPartner';
      await service.syncStates({ entityType });

      const [queryStatement] = paginateSyncStates.main.mock.calls[0];
      expect(queryStatement.where).toEqual(
        expect.objectContaining({
          entityType: { eq: entityType },
        }),
      );
      expect(() => QueryDslValidator.validate(queryStatement)).not.toThrow();
    });

    it('combines connectionId and entityType filters', async () => {
      const connectionId = 'conn-uuid-abc';
      const entityType = 'BusinessPartner';
      await service.syncStates({ connectionId, entityType });

      const [queryStatement] = paginateSyncStates.main.mock.calls[0];
      expect(queryStatement.where).toEqual(
        expect.objectContaining({
          connectionId: { eq: connectionId },
          entityType: { eq: entityType },
        }),
      );
      expect(() => QueryDslValidator.validate(queryStatement)).not.toThrow();
    });

    it('returns the pagination result from the delegate paginate service', async () => {
      const mockResult = { total: 1, count: 1, rows: [{ id: 'sync-1' }] };
      paginateSyncStates.main.mockResolvedValue(mockResult);

      const result = await service.syncStates({});

      expect(result).toBe(mockResult);
    });
  });
});
