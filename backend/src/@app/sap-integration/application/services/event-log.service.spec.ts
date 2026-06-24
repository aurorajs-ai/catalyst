// SYNTHESIZED — first test for EventLogService. Reconcile when the project gains
// a broader test baseline. Anchored on the catalyst-backend-testing skill template.
import { SapIntegrationSapEventLogStatusEnum } from '@api/graphql';
import {
  SapIntegrationFindSapEventLogService,
  SapIntegrationUpdateSapEventLogByIdService,
} from '@app/sap-integration/sap-event-log';
import { Operator } from '@aurorajs.dev/core-back';
import { Test, TestingModule } from '@nestjs/testing';
import { EventLogService } from './event-log.service';

// ─── Fixtures ────────────────────────────────────────────────────────────────

const EXISTING_ROW = {
  id: 'row-uuid-001',
  eventId: 'cloud-evt-abc',
  status: SapIntegrationSapEventLogStatusEnum.RECEIVED,
  attempts: 2,
  lastAttemptAt: null,
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** The exact QueryStatement shape EventLogService must pass to findService.main. */
const expectedQuery = (eventId: string) => ({
  where: { eventId: { [Operator.eq]: eventId } },
});

// ─── Suite ───────────────────────────────────────────────────────────────────

describe('EventLogService', () => {
  let service: EventLogService;
  let findService: { main: jest.Mock };
  let updateByIdService: { main: jest.Mock };

  beforeEach(async () => {
    findService = { main: jest.fn() };
    updateByIdService = { main: jest.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventLogService,
        { provide: SapIntegrationFindSapEventLogService, useValue: findService },
        { provide: SapIntegrationUpdateSapEventLogByIdService, useValue: updateByIdService },
      ],
    }).compile();

    service = module.get(EventLogService);
  });

  afterEach(() => jest.clearAllMocks());

  // ─── markProcessed ──────────────────────────────────────────────────────────

  describe('markProcessed()', () => {
    it('calls findService.main with the bracketed [Operator.eq] query shape — a bare "eq" key would miss', async () => {
      findService.main.mockResolvedValue(EXISTING_ROW);

      await service.markProcessed('cloud-evt-abc', 1);

      // CRITICAL regression guard: if bare `eq` is used instead of `[Operator.eq]`,
      // Operator.eq === '[eq]' so the query object key differs and this assertion fails.
      expect(findService.main).toHaveBeenCalledWith(expectedQuery('cloud-evt-abc'));
    });

    it('updates the row with status=PROCESSED, the given attempts count, and a non-null lastAttemptAt', async () => {
      findService.main.mockResolvedValue(EXISTING_ROW);

      await service.markProcessed('cloud-evt-abc', 3);

      const updateCall = updateByIdService.main.mock.calls[0][0];
      expect(updateCall.id).toBe(EXISTING_ROW.id);
      expect(updateCall.status).toBe(SapIntegrationSapEventLogStatusEnum.PROCESSED);
      // Task 1.1: attempts must be the real BullMQ attemptsMade (given value), not a flag
      expect(updateCall.attempts).toBe(3);
      // Task 1.1: lastAttemptAt must be set on success (not only on dead-letter)
      expect(updateCall.lastAttemptAt).toBeDefined();
      expect(updateCall.lastAttemptAt).not.toBeNull();
    });

    it('stores attempts=1 when processing succeeds on the first try (attemptsMade=1)', async () => {
      findService.main.mockResolvedValue(EXISTING_ROW);

      await service.markProcessed('cloud-evt-abc', 1);

      const updateCall = updateByIdService.main.mock.calls[0][0];
      expect(updateCall.attempts).toBe(1);
    });

    it('stores the given attempts count unchanged — no +1 adjustment inside the service', async () => {
      findService.main.mockResolvedValue(EXISTING_ROW);

      await service.markProcessed('cloud-evt-abc', 5);

      const updateCall = updateByIdService.main.mock.calls[0][0];
      expect(updateCall.attempts).toBe(5);
    });

    it('does NOT call updateByIdService when no row is found', async () => {
      findService.main.mockResolvedValue(null);

      await service.markProcessed('nonexistent-evt', 1);

      expect(updateByIdService.main).not.toHaveBeenCalled();
    });

    it('returns void without throwing when no row is found', async () => {
      findService.main.mockResolvedValue(null);

      await expect(service.markProcessed('nonexistent-evt', 1)).resolves.toBeUndefined();
    });
  });

  // ─── markDeadLettered ───────────────────────────────────────────────────────

  describe('markDeadLettered()', () => {
    it('calls findService.main with the bracketed [Operator.eq] query shape — a bare "eq" key would miss', async () => {
      findService.main.mockResolvedValue(EXISTING_ROW);

      await service.markDeadLettered('cloud-evt-abc', 3);

      // CRITICAL regression guard: mirrors markProcessed — same operator bug vector.
      expect(findService.main).toHaveBeenCalledWith(expectedQuery('cloud-evt-abc'));
    });

    it('updates the row with status=DEAD_LETTERED, the real attempts count (not +1 flag), and a non-null lastAttemptAt', async () => {
      findService.main.mockResolvedValue(EXISTING_ROW);

      // Task 1.2: real attempt count (e.g. 5), NOT row.attempts+1 (which was always 1 or 3)
      await service.markDeadLettered('cloud-evt-abc', 5);

      const updateCall = updateByIdService.main.mock.calls[0][0];
      expect(updateCall.id).toBe(EXISTING_ROW.id);
      expect(updateCall.status).toBe(SapIntegrationSapEventLogStatusEnum.DEAD_LETTERED);
      // Must be the given count, not derived from row.attempts
      expect(updateCall.attempts).toBe(5);
      expect(updateCall.lastAttemptAt).toBeDefined();
      expect(updateCall.lastAttemptAt).not.toBeNull();
    });

    it('stores the exact given attempts count — does NOT add +1 (old flag behaviour is gone)', async () => {
      findService.main.mockResolvedValue(EXISTING_ROW);

      await service.markDeadLettered('cloud-evt-abc', 3);

      const updateCall = updateByIdService.main.mock.calls[0][0];
      // Old behaviour: (row.attempts ?? 0) + 1 = (2) + 1 = 3 — coincidentally passes.
      // New behaviour: given value 3 stored directly.
      // Test with a value that diverges from old formula to prove the semantic:
      await jest.clearAllMocks();
      findService.main.mockResolvedValue(EXISTING_ROW);
      await service.markDeadLettered('cloud-evt-abc', 7);
      const call2 = updateByIdService.main.mock.calls[0][0];
      // Old formula would give row.attempts(2) + 1 = 3, NOT 7
      expect(call2.attempts).toBe(7);
    });

    it('does NOT call updateByIdService when no row is found', async () => {
      findService.main.mockResolvedValue(null);

      await service.markDeadLettered('nonexistent-evt', 3);

      expect(updateByIdService.main).not.toHaveBeenCalled();
    });

    it('returns void without throwing when no row is found', async () => {
      findService.main.mockResolvedValue(null);

      await expect(service.markDeadLettered('nonexistent-evt', 3)).resolves.toBeUndefined();
    });
  });
});
