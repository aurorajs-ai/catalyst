/**
 * Unit tests for ReportingDeleteReportFavoriteByIdHandler.
 *
 * BR-REPORT-FAVORITE: accountId ALWAYS from currentAccount, NEVER from a
 * client-supplied argument. The generated scaffold took `accountId` as a
 * plain positional arg and used it directly for both the lookup and the
 * delete — an IDOR: any authenticated caller could delete another account's
 * favorite by supplying that account's id. This test fails against that bug
 * and passes once accountId is resolved from handlerMeta.currentAccount.id.
 *
 * accountId/reportId fixtures use real UUIDs to mirror the sibling
 * create/update handler specs (decorator-fires-in-TestingModule gotcha —
 * see catalyst-backend-testing skill).
 */
import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';

import {
  ReportingDeleteReportFavoriteByIdService,
  ReportingFindReportFavoriteByIdService,
} from '@app/reporting/report-favorite/index.js';

import { ReportingDeleteReportFavoriteByIdHandler } from './reporting-delete-report-favorite-by-id.handler.js';

const REPORT_ID = 'aaaaaaaa-0000-4000-8000-000000000011';
const JWT_ACCOUNT_ID = 'aaaaaaaa-0000-4000-8000-000000000001';

const makeAccount = (id = JWT_ACCOUNT_ID) => ({
  id,
  dTenants: ['tenant-A'],
  dPermissions: { all: ['reporting.reportFavorite.delete'] },
});

describe('ReportingDeleteReportFavoriteByIdHandler', () => {
  let handler: ReportingDeleteReportFavoriteByIdHandler;

  const mockEventEmitter = { emit: vi.fn() };
  const mockDeleteByIdService = { main: vi.fn() };
  const mockFindByIdService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReportingDeleteReportFavoriteByIdHandler,
        { provide: EventEmitter2, useValue: mockEventEmitter },
        { provide: ReportingDeleteReportFavoriteByIdService, useValue: mockDeleteByIdService },
        { provide: ReportingFindReportFavoriteByIdService, useValue: mockFindByIdService },
      ],
    }).compile();

    handler = moduleRef.get(ReportingDeleteReportFavoriteByIdHandler);
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 1: accountId is resolved from currentAccount.id — a client
  // cannot control which account's favorite gets looked up or deleted.
  // ────────────────────────────────────────────────────────────────────────
  it('resolves accountId from currentAccount.id for both lookup and delete (IDOR fix)', async () => {
    const account = makeAccount(JWT_ACCOUNT_ID);
    mockFindByIdService.main.mockResolvedValue({ reportId: REPORT_ID, accountId: account.id });

    await handler.main(REPORT_ID, undefined, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    expect(mockFindByIdService.main).toHaveBeenCalledWith(
      REPORT_ID,
      JWT_ACCOUNT_ID,
      undefined,
      expect.anything(),
    );

    expect(mockDeleteByIdService.main).toHaveBeenCalledWith(
      REPORT_ID,
      JWT_ACCOUNT_ID,
      undefined,
      expect.anything(),
    );
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 2: No currentAccount → fail closed with UnauthorizedException.
  // ────────────────────────────────────────────────────────────────────────
  it('throws UnauthorizedException when currentAccount is absent (fail closed)', async () => {
    await expect(
      handler.main(REPORT_ID, undefined, {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
      } as any),
    ).rejects.toThrow(UnauthorizedException);

    expect(mockFindByIdService.main).not.toHaveBeenCalled();
    expect(mockDeleteByIdService.main).not.toHaveBeenCalled();
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 3: existing NotFoundException behavior is preserved once scoped
  // to currentAccount.id — no favorite for THIS account+reportId → 404.
  // ────────────────────────────────────────────────────────────────────────
  it('throws NotFoundException when no favorite exists for reportId+currentAccount.id', async () => {
    mockFindByIdService.main.mockResolvedValue(null);

    await expect(
      handler.main(REPORT_ID, undefined, {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
        currentAccount: makeAccount(),
      } as any),
    ).rejects.toThrow(NotFoundException);

    expect(mockDeleteByIdService.main).not.toHaveBeenCalled();
  });
});
