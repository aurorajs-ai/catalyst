/**
 * Unit tests for ReportingFindReportFavoriteHandler.
 *
 * BR-REPORT-FAVORITE: accountId ALWAYS from currentAccount, NEVER from a
 * client-supplied filter. The generated scaffold forwarded the client
 * `queryStatement` straight to the find service with no account scoping — an
 * IDOR: an authenticated caller could read ANY account's favorite by
 * crafting a `queryStatement.where` that matches it (or an empty/omitted
 * where matching the first row overall). This test fails against that bug
 * and passes once the handler merges `accountId` (from
 * handlerMeta.currentAccount.id) into the WHERE clause sent to the service.
 * Mirrors the already-hardened get-list handler spec — including the EXACT
 * structural assertion on the `and` combinator (a loose
 * `toContain`/`not.toHaveBeenCalledWith` pair does not catch an
 * `and` → `or` mutation).
 *
 * F3 Drizzle cutover: the canonical Aurora Query DSL uses `and`/`or` as plain
 * string keys (never `[Operator.and]` computed brackets) and every leaf
 * comparison as an operator OBJECT (`{ eq: value }`), never a bare scalar.
 */
import { QueryDslValidator } from '@aurorajs.dev/core-back';
import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { ReportingFindReportFavoriteService } from '@app/reporting/report-favorite/index.js';

import { ReportingFindReportFavoriteHandler } from './reporting-find-report-favorite.handler.js';

const JWT_ACCOUNT_ID = 'aaaaaaaa-0000-4000-8000-000000000001';
const ATTACKER_ACCOUNT_ID = 'aaaaaaaa-0000-4000-8000-000000000002';
const REPORT_ID = 'aaaaaaaa-0000-4000-8000-000000000011';

const makeAccount = (id = JWT_ACCOUNT_ID) => ({
  id,
  dTenants: ['tenant-A'],
  dPermissions: { all: ['reporting.reportFavorite.get'] },
});

describe('ReportingFindReportFavoriteHandler', () => {
  let handler: ReportingFindReportFavoriteHandler;

  const mockFindService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReportingFindReportFavoriteHandler,
        { provide: ReportingFindReportFavoriteService, useValue: mockFindService },
      ],
    }).compile();

    handler = moduleRef.get(ReportingFindReportFavoriteHandler);
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 1: no client-supplied WHERE at all — must still be scoped to
  // currentAccount.id, not fall through to the first favorite overall.
  // ────────────────────────────────────────────────────────────────────────
  it('scopes the query to currentAccount.id when the client sends no where clause', async () => {
    const account = makeAccount(JWT_ACCOUNT_ID);
    mockFindService.main.mockResolvedValue({ reportId: REPORT_ID, accountId: JWT_ACCOUNT_ID });

    await handler.main(undefined, undefined, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    expect(mockFindService.main).toHaveBeenCalledWith(
      expect.objectContaining({ where: { accountId: { eq: JWT_ACCOUNT_ID } } }),
      undefined,
      expect.anything(),
    );

    // ANTI-THEATER: feed the exact shape through the REAL validator.
    const [calledWith] = mockFindService.main.mock.calls[0];
    expect(() => QueryDslValidator.validate(calledWith)).not.toThrow();
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 2: a hostile client-supplied where (targeting another account's
  // accountId) is combined with — never replaces — the currentAccount.id
  // scope, so it cannot escape the account boundary. EXACT structural
  // assertion on the `and` combinator (catches an `and` → `or` regression).
  // ────────────────────────────────────────────────────────────────────────
  it('merges (does not replace) a client-supplied where with currentAccount.id scoping via the canonical `and` combinator', async () => {
    const account = makeAccount(JWT_ACCOUNT_ID);
    mockFindService.main.mockResolvedValue({ reportId: REPORT_ID, accountId: ATTACKER_ACCOUNT_ID });

    await handler.main({ where: { accountId: { eq: ATTACKER_ACCOUNT_ID } } } as any, undefined, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    const [scopedQueryStatement] = mockFindService.main.mock.calls[0];

    expect(scopedQueryStatement.where).toEqual({
      and: [{ accountId: { eq: ATTACKER_ACCOUNT_ID } }, { accountId: { eq: JWT_ACCOUNT_ID } }],
    });

    // ANTI-THEATER: feed the exact shape through the REAL validator.
    expect(() => QueryDslValidator.validate(scopedQueryStatement)).not.toThrow();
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

    expect(mockFindService.main).not.toHaveBeenCalled();
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 4: existing NotFoundException behavior is preserved once
  // scoped to currentAccount.id.
  // ────────────────────────────────────────────────────────────────────────
  it('throws NotFoundException when no favorite matches the scoped query', async () => {
    mockFindService.main.mockResolvedValue(null);

    await expect(
      handler.main(undefined, undefined, {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
        currentAccount: makeAccount(),
      } as any),
    ).rejects.toThrow(NotFoundException);
  });
});
