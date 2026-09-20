// SYNTHESIZED — first test for EventLogService. Reconcile when the project gains
// a broader test baseline. Anchored on the catalyst-backend-testing skill template.
//
// F3 Drizzle cutover: the canonical Aurora Query DSL leaf form is a plain string
// operator key — `{ eventId: { eq: eventId } }` — NOT a computed-key bracket
// (`{ eventId: { [Operator.eq]: eventId } }`). QueryDslValidator's
// default-deny whitelist rejects the bracketed/legacy shape at runtime.
import { SapIntegrationSapEventLogStatusEnum } from '@api/graphql.js';
import {
  SapIntegrationFindSapEventLogService,
  SapIntegrationUpdateSapEventLogByIdService,
} from '@app/sap-integration/sap-event-log/index.js';
import { QueryDslValidator } from '@aurorajs.dev/core-back';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { EventLogService } from './event-log.service.js';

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
  where: { eventId: { eq: eventId } },
});

// ─── Suite ───────────────────────────────────────────────────────────────────

describe('EventLogService', () => {
  let service: EventLogService;
  let findService: { main: Mock };
  let updateByIdService: { main: Mock };

  beforeEach(async () => {
    findService = { main: vi.fn() };
    updateByIdService = { main: vi.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventLogService,
        { provide: SapIntegrationFindSapEventLogService, useValue: findService },
        { provide: SapIntegrationUpdateSapEventLogByIdService, useValue: updateByIdService },
      ],
    }).compile();

    service = module.get(EventLogService);
  });

  afterEach(() => vi.clearAllMocks());

  // ─── markProcessed ──────────────────────────────────────────────────────────

  describe('markProcessed()', () => {
    it('calls findService.main with the canonical Aurora Query DSL leaf shape ({ eq: value })', async () => {
      findService.main.mockResolvedValue(EXISTING_ROW);

      await service.markProcessed('cloud-evt-abc', 1);

      // CRITICAL regression guard: a computed-key bracket (`[Operator.eq]` → '[eq]')
      // produces a DIFFERENT object key than the canonical plain string `eq` and
      // is rejected by QueryDslValidator's default-deny whitelist.
      expect(findService.main).toHaveBeenCalledWith(expectedQuery('cloud-evt-abc'));

      // ANTI-THEATER: feed the exact shape through the REAL validator.
      const [calledWith] = findService.main.mock.calls[0];
      expect(() => QueryDslValidator.validate(calledWith)).not.toThrow();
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
    it('calls findService.main with the canonical Aurora Query DSL leaf shape ({ eq: value })', async () => {
      findService.main.mockResolvedValue(EXISTING_ROW);

      await service.markDeadLettered('cloud-evt-abc', 3);

      // CRITICAL regression guard: mirrors markProcessed — same operator bug vector.
      expect(findService.main).toHaveBeenCalledWith(expectedQuery('cloud-evt-abc'));

      // ANTI-THEATER: feed the exact shape through the REAL validator.
      const [calledWith] = findService.main.mock.calls[0];
      expect(() => QueryDslValidator.validate(calledWith)).not.toThrow();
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
      // EXISTING_ROW.attempts === 2, so the old `(row.attempts ?? 0) + 1` formula would
      // store 3. Passing 7 proves the stored value is the given count, not derived from the row.
      findService.main.mockResolvedValue(EXISTING_ROW);

      await service.markDeadLettered('cloud-evt-abc', 7);

      const updateCall = updateByIdService.main.mock.calls[0][0];
      expect(updateCall.attempts).toBe(7);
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

  // ─── status is the discriminator, not attempts (spec scenario 4 / design D3) ──

  describe('status discriminates the outcome, not attempts', () => {
    it('writes a different status for the SAME attempts count — attempts does not encode success vs dead-letter', async () => {
      findService.main.mockResolvedValue(EXISTING_ROW);

      await service.markProcessed('cloud-evt-abc', 3);
      await service.markDeadLettered('cloud-evt-abc', 3);

      const [processedCall, deadLetteredCall] = updateByIdService.main.mock.calls.map((c) => c[0]);
      // Same effort on both paths ...
      expect(processedCall.attempts).toBe(3);
      expect(deadLetteredCall.attempts).toBe(3);
      // ... yet the outcome is told apart ONLY by status — so no separate boolean column is needed.
      expect(processedCall.status).toBe(SapIntegrationSapEventLogStatusEnum.PROCESSED);
      expect(deadLetteredCall.status).toBe(SapIntegrationSapEventLogStatusEnum.DEAD_LETTERED);
      expect(processedCall.status).not.toBe(deadLetteredCall.status);
    });
  });
});
