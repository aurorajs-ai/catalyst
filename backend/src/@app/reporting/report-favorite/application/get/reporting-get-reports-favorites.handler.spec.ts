/**
 * Unit tests for ReportingGetReportsFavoritesHandler.
 *
 * BR-REPORT-FAVORITE: accountId ALWAYS from currentAccount, NEVER from a
 * client-supplied filter. The generated scaffold forwarded the client
 * `queryStatement` straight to the get service with no account scoping — an
 * IDOR: an authenticated caller could read ANY account's favorites by
 * crafting a `queryStatement.where` that matches them (or an empty/omitted
 * where matching everyone). This test fails against that bug and passes once
 * the handler merges `accountId` (from handlerMeta.currentAccount.id) into
 * the WHERE clause sent to the service. Mirrors the already-hardened
 * bulk-delete handler spec — including the EXACT structural assertion on the
 * Operator.and combinator (a loose `toContain`/`not.toHaveBeenCalledWith`
 * pair does not catch an Operator.and → Operator.or mutation; see the A1
 * finding on reporting-delete-reports-favorites.handler.spec.ts).
 */
import { Operator } from '@aurorajs.dev/core-back';
import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { ReportingGetReportsFavoritesService } from '@app/reporting/report-favorite';

import { ReportingGetReportsFavoritesHandler } from './reporting-get-reports-favorites.handler';

const JWT_ACCOUNT_ID = 'aaaaaaaa-0000-4000-8000-000000000001';
const ATTACKER_ACCOUNT_ID = 'aaaaaaaa-0000-4000-8000-000000000002';

const makeAccount = (id = JWT_ACCOUNT_ID) => ({
  id,
  dTenants: ['tenant-A'],
  dPermissions: { all: ['reporting.reportFavorite.get'] },
});

describe('ReportingGetReportsFavoritesHandler', () => {
  let handler: ReportingGetReportsFavoritesHandler;

  const mockGetService = { main: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReportingGetReportsFavoritesHandler,
        { provide: ReportingGetReportsFavoritesService, useValue: mockGetService },
      ],
    }).compile();

    handler = moduleRef.get(ReportingGetReportsFavoritesHandler);
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 1: no client-supplied WHERE at all — must still be scoped to
  // currentAccount.id, not return everyone's favorites.
  // ────────────────────────────────────────────────────────────────────────
  it('scopes the query to currentAccount.id when the client sends no where clause', async () => {
    const account = makeAccount(JWT_ACCOUNT_ID);
    mockGetService.main.mockResolvedValue([]);

    await handler.main(undefined, undefined, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    expect(mockGetService.main).toHaveBeenCalledWith(
      expect.objectContaining({ where: { accountId: JWT_ACCOUNT_ID } }),
      undefined,
      expect.anything(),
    );
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 2: a hostile client-supplied where (targeting another account's
  // accountId) is combined with — never replaces — the currentAccount.id
  // scope, so it cannot escape the account boundary. EXACT structural
  // assertion on the Operator.and combinator (catches an Operator.and →
  // Operator.or regression).
  // ────────────────────────────────────────────────────────────────────────
  it('merges (does not replace) a client-supplied where with currentAccount.id scoping via Operator.and', async () => {
    const account = makeAccount(JWT_ACCOUNT_ID);
    mockGetService.main.mockResolvedValue([]);

    await handler.main({ where: { accountId: ATTACKER_ACCOUNT_ID } } as any, undefined, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    const [scopedQueryStatement] = mockGetService.main.mock.calls[0];

    expect(scopedQueryStatement.where).toEqual({
      [Operator.and]: [{ accountId: ATTACKER_ACCOUNT_ID }, { accountId: JWT_ACCOUNT_ID }],
    });
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 3: No currentAccount → fail closed with UnauthorizedException.
  // ────────────────────────────────────────────────────────────────────────
  it('throws UnauthorizedException when currentAccount is absent (fail closed)', async () => {
    await expect(
      handler.main(undefined, undefined, {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
      } as any),
    ).rejects.toThrow(UnauthorizedException);

    expect(mockGetService.main).not.toHaveBeenCalled();
  });
});
