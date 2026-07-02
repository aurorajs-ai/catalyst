/**
 * Unit tests for ReportingFindReportFavoriteByIdHandler.
 *
 * BR-REPORT-FAVORITE: accountId ALWAYS from currentAccount, NEVER from a
 * client-supplied argument. The generated scaffold took `accountId` as a
 * plain positional arg and used it directly for the lookup — an IDOR: any
 * authenticated caller could read another account's favorite state by
 * supplying that account's id. This test fails against that bug and passes
 * once accountId is resolved from handlerMeta.currentAccount.id. Mirrors the
 * already-hardened delete-by-id handler spec (no vacuous negative
 * assertions — the client `accountId` arg is removed entirely, so there is
 * no hostile-input surface left to assert against; see A3 finding on the
 * sibling delete-by-id spec).
 */
import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { ReportingFindReportFavoriteByIdService } from '@app/reporting/report-favorite';

import { ReportingFindReportFavoriteByIdHandler } from './reporting-find-report-favorite-by-id.handler';

const REPORT_ID = 'aaaaaaaa-0000-4000-8000-000000000011';
const JWT_ACCOUNT_ID = 'aaaaaaaa-0000-4000-8000-000000000001';

const makeAccount = (id = JWT_ACCOUNT_ID) => ({
  id,
  dTenants: ['tenant-A'],
  dPermissions: { all: ['reporting.reportFavorite.get'] },
});

describe('ReportingFindReportFavoriteByIdHandler', () => {
  let handler: ReportingFindReportFavoriteByIdHandler;

  const mockFindByIdService = { main: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReportingFindReportFavoriteByIdHandler,
        { provide: ReportingFindReportFavoriteByIdService, useValue: mockFindByIdService },
      ],
    }).compile();

    handler = moduleRef.get(ReportingFindReportFavoriteByIdHandler);
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 1: accountId is resolved from currentAccount.id — a client
  // cannot control which account's favorite gets looked up (IDOR fix).
  // ────────────────────────────────────────────────────────────────────────
  it('resolves accountId from currentAccount.id for the lookup (IDOR fix)', async () => {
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
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 3: existing NotFoundException behavior is preserved once
  // scoped to currentAccount.id — no favorite for THIS account+reportId → 404.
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
  });
});
