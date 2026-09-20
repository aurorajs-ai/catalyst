/**
 * Unit tests for ReportingCreateReportsFavoritesHandler (bulk create).
 *
 * BR-REPORT-FAVORITE: accountId ALWAYS from currentAccount, NEVER from payload
 * — same rule as the single create handler, applied per array item.
 *
 * accountId/reportId fixtures use real UUIDs: the handler is decorated with
 * @ApplySchema({ schema: ReportingReportFavoriteFieldSchema, operation: 'create' }),
 * whose `id` type handler validates the UUID format via @Sanitize BEFORE
 * main() runs (decorator-fires-in-TestingModule gotcha — see
 * catalyst-backend-testing skill).
 */
import { UnauthorizedException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';

import { ReportingCreateReportsFavoritesService } from '@app/reporting/report-favorite/index.js';

import { ReportingCreateReportsFavoritesHandler } from './reporting-create-reports-favorites.handler.js';

const REPORT_ID_1 = 'aaaaaaaa-0000-4000-8000-000000000011';
const REPORT_ID_2 = 'aaaaaaaa-0000-4000-8000-000000000012';
const JWT_ACCOUNT_ID = 'aaaaaaaa-0000-4000-8000-000000000001';
const ATTACKER_ACCOUNT_ID = 'aaaaaaaa-0000-4000-8000-000000000002';
const OTHER_ATTACKER_ACCOUNT_ID = 'aaaaaaaa-0000-4000-8000-000000000003';

const makeAccount = (id = JWT_ACCOUNT_ID) => ({
  id,
  dTenants: ['tenant-A'],
  dPermissions: { all: ['reporting.reportFavorite.create'] },
});

describe('ReportingCreateReportsFavoritesHandler', () => {
  let handler: ReportingCreateReportsFavoritesHandler;

  const mockEventEmitter = { emit: vi.fn() };
  const mockCreateService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReportingCreateReportsFavoritesHandler,
        { provide: EventEmitter2, useValue: mockEventEmitter },
        { provide: ReportingCreateReportsFavoritesService, useValue: mockCreateService },
      ],
    }).compile();

    handler = moduleRef.get(ReportingCreateReportsFavoritesHandler);
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 1: Every item's accountId is overridden, regardless of what the
  // client sent — including a mix of missing / attacker-supplied values.
  // ────────────────────────────────────────────────────────────────────────
  it('overrides accountId on every array item with currentAccount.id', async () => {
    const account = makeAccount(JWT_ACCOUNT_ID);

    await handler.main(
      [
        { reportId: REPORT_ID_1, accountId: ATTACKER_ACCOUNT_ID, isFavorite: true } as any,
        { reportId: REPORT_ID_2, accountId: OTHER_ATTACKER_ACCOUNT_ID, isFavorite: true } as any,
      ],
      { timezone: 'UTC', repositoryOptions: { auditing: null }, currentAccount: account } as any,
    );

    expect(mockCreateService.main).toHaveBeenCalledWith(
      [
        expect.objectContaining({ reportId: REPORT_ID_1, accountId: JWT_ACCOUNT_ID }),
        expect.objectContaining({ reportId: REPORT_ID_2, accountId: JWT_ACCOUNT_ID }),
      ],
      expect.anything(),
    );
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 2: No currentAccount → fail closed with UnauthorizedException.
  // ────────────────────────────────────────────────────────────────────────
  it('throws UnauthorizedException when currentAccount is absent', async () => {
    await expect(
      handler.main(
        [{ reportId: REPORT_ID_1, accountId: ATTACKER_ACCOUNT_ID, isFavorite: true } as any],
        { timezone: 'UTC', repositoryOptions: { auditing: null } } as any,
      ),
    ).rejects.toThrow(UnauthorizedException);

    expect(mockCreateService.main).not.toHaveBeenCalled();
  });
});
