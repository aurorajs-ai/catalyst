/**
 * Unit tests for ReportingUpdateReportFavoriteByIdHandler.
 *
 * BR-REPORT-FAVORITE: accountId ALWAYS from currentAccount, NEVER from payload.
 * The favorite's composite key is (reportId, accountId) — both the lookup and
 * the write MUST use currentAccount.id, never the client-supplied accountId.
 *
 * accountId/reportId fixtures use real UUIDs: the handler is decorated with
 * @ApplySchema({ schema: ReportingReportFavoriteFieldSchema, operation: 'update' }),
 * whose `id` type handler validates the UUID format via @Sanitize BEFORE
 * main() runs (decorator-fires-in-TestingModule gotcha — see
 * catalyst-backend-testing skill).
 */
import { UnauthorizedException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';

import {
  ReportingFindReportFavoriteByIdService,
  ReportingUpdateReportFavoriteByIdService,
} from '@app/reporting/report-favorite/index.js';

import { ReportingUpdateReportFavoriteByIdHandler } from './reporting-update-report-favorite-by-id.handler.js';

const REPORT_ID = 'aaaaaaaa-0000-4000-8000-000000000011';
const JWT_ACCOUNT_ID = 'aaaaaaaa-0000-4000-8000-000000000001';
const ATTACKER_ACCOUNT_ID = 'aaaaaaaa-0000-4000-8000-000000000002';

const makeAccount = (id = JWT_ACCOUNT_ID) => ({
  id,
  dTenants: ['tenant-A'],
  dPermissions: { all: ['reporting.reportFavorite.update'] },
});

describe('ReportingUpdateReportFavoriteByIdHandler', () => {
  let handler: ReportingUpdateReportFavoriteByIdHandler;

  const mockEventEmitter = { emit: vi.fn() };
  const mockUpdateByIdService = { main: vi.fn() };
  const mockFindByIdService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReportingUpdateReportFavoriteByIdHandler,
        { provide: EventEmitter2, useValue: mockEventEmitter },
        { provide: ReportingUpdateReportFavoriteByIdService, useValue: mockUpdateByIdService },
        { provide: ReportingFindReportFavoriteByIdService, useValue: mockFindByIdService },
      ],
    }).compile();

    handler = moduleRef.get(ReportingUpdateReportFavoriteByIdHandler);
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 1: lookup is scoped by currentAccount.id, NOT the client-supplied
  // accountId. This FAILS against the bug where payload.accountId (attacker
  // controlled) reached findByIdService directly — cross-account IDOR.
  // ────────────────────────────────────────────────────────────────────────
  it('looks up the favorite using currentAccount.id, ignoring payload.accountId', async () => {
    const account = makeAccount(JWT_ACCOUNT_ID);
    mockFindByIdService.main.mockResolvedValue({
      reportId: REPORT_ID,
      accountId: account.id,
      isFavorite: true,
    });

    await handler.main(
      { reportId: REPORT_ID, accountId: ATTACKER_ACCOUNT_ID, isFavorite: false } as any,
      undefined,
      { timezone: 'UTC', repositoryOptions: { auditing: null }, currentAccount: account } as any,
    );

    expect(mockFindByIdService.main).toHaveBeenCalledWith(
      REPORT_ID,
      JWT_ACCOUNT_ID,
      undefined,
      expect.anything(),
    );
    expect(mockFindByIdService.main).not.toHaveBeenCalledWith(
      REPORT_ID,
      ATTACKER_ACCOUNT_ID,
      undefined,
      expect.anything(),
    );
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 2: the write is also scoped by currentAccount.id, not the payload.
  // ────────────────────────────────────────────────────────────────────────
  it('writes the update using currentAccount.id, ignoring payload.accountId', async () => {
    const account = makeAccount(JWT_ACCOUNT_ID);
    mockFindByIdService.main.mockResolvedValue({
      reportId: REPORT_ID,
      accountId: account.id,
      isFavorite: true,
    });

    await handler.main(
      { reportId: REPORT_ID, accountId: ATTACKER_ACCOUNT_ID, isFavorite: false } as any,
      undefined,
      { timezone: 'UTC', repositoryOptions: { auditing: null }, currentAccount: account } as any,
    );

    expect(mockUpdateByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({ reportId: REPORT_ID, accountId: JWT_ACCOUNT_ID }),
      undefined,
      expect.anything(),
    );
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 3: No currentAccount → fail closed with UnauthorizedException.
  // ────────────────────────────────────────────────────────────────────────
  it('throws UnauthorizedException when currentAccount is absent', async () => {
    await expect(
      handler.main(
        { reportId: REPORT_ID, accountId: ATTACKER_ACCOUNT_ID, isFavorite: false } as any,
        undefined,
        {
          timezone: 'UTC',
          repositoryOptions: { auditing: null },
        } as any,
      ),
    ).rejects.toThrow(UnauthorizedException);

    expect(mockFindByIdService.main).not.toHaveBeenCalled();
    expect(mockUpdateByIdService.main).not.toHaveBeenCalled();
  });
});
