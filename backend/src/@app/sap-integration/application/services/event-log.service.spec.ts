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

      await service.markProcessed('cloud-evt-abc');

      // CRITICAL regression guard: if bare `eq` is used instead of `[Operator.eq]`,
      // Operator.eq === '[eq]' so the query object key differs and this assertion fails.
      expect(findService.main).toHaveBeenCalledWith(expectedQuery('cloud-evt-abc'));
    });

    it('updates the row with status=PROCESSED when the row is found', async () => {
      findService.main.mockResolvedValue(EXISTING_ROW);

      await service.markProcessed('cloud-evt-abc');

      expect(updateByIdService.main).toHaveBeenCalledWith({
        id: EXISTING_ROW.id,
        status: SapIntegrationSapEventLogStatusEnum.PROCESSED,
      });
    });

    it('does NOT call updateByIdService when no row is found', async () => {
      findService.main.mockResolvedValue(null);

      await service.markProcessed('nonexistent-evt');

      expect(updateByIdService.main).not.toHaveBeenCalled();
    });

    it('returns void without throwing when no row is found', async () => {
      findService.main.mockResolvedValue(null);

      await expect(service.markProcessed('nonexistent-evt')).resolves.toBeUndefined();
    });
  });

  // ─── markDeadLettered ───────────────────────────────────────────────────────

  describe('markDeadLettered()', () => {
    it('calls findService.main with the bracketed [Operator.eq] query shape — a bare "eq" key would miss', async () => {
      findService.main.mockResolvedValue(EXISTING_ROW);

      await service.markDeadLettered('cloud-evt-abc');

      // CRITICAL regression guard: mirrors markProcessed — same operator bug vector.
      expect(findService.main).toHaveBeenCalledWith(expectedQuery('cloud-evt-abc'));
    });

    it('updates the row with status=DEAD_LETTERED and increments attempts when found', async () => {
      findService.main.mockResolvedValue(EXISTING_ROW);

      await service.markDeadLettered('cloud-evt-abc');

      const updateCall = updateByIdService.main.mock.calls[0][0];
      expect(updateCall.id).toBe(EXISTING_ROW.id);
      expect(updateCall.status).toBe(SapIntegrationSapEventLogStatusEnum.DEAD_LETTERED);
      expect(updateCall.attempts).toBe(EXISTING_ROW.attempts + 1); // 2 + 1 = 3
      expect(updateCall.lastAttemptAt).toBeDefined();
    });

    it('increments attempts from 0 when attempts is null', async () => {
      findService.main.mockResolvedValue({ ...EXISTING_ROW, attempts: null });

      await service.markDeadLettered('cloud-evt-abc');

      const updateCall = updateByIdService.main.mock.calls[0][0];
      expect(updateCall.attempts).toBe(1);
    });

    it('does NOT call updateByIdService when no row is found', async () => {
      findService.main.mockResolvedValue(null);

      await service.markDeadLettered('nonexistent-evt');

      expect(updateByIdService.main).not.toHaveBeenCalled();
    });

    it('returns void without throwing when no row is found', async () => {
      findService.main.mockResolvedValue(null);

      await expect(service.markDeadLettered('nonexistent-evt')).resolves.toBeUndefined();
    });
  });
});
