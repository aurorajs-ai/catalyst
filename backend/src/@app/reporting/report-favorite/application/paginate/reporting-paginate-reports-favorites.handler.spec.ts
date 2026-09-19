/**
 * Unit tests for ReportingPaginateReportsFavoritesHandler.
 *
 * BR-REPORT-FAVORITE: accountId ALWAYS from currentAccount, NEVER from a
 * client-supplied filter. The generated scaffold forwarded the client
 * `queryStatement` straight to the paginate service with no account scoping —
 * an IDOR: an authenticated caller could page through ANY account's
 * favorites by crafting a `queryStatement.where` that matches them (or an
 * empty/omitted where matching everyone). This test fails against that bug
 * and passes once the handler merges `accountId` (from
 * handlerMeta.currentAccount.id) into the WHERE clause sent to the service.
 * Mirrors the already-hardened get-list handler spec — including the EXACT
 * structural assertion on the `and` combinator (a loose
 * `toContain`/`not.toHaveBeenCalledWith` pair does not catch an `and` → `or`
 * mutation).
 *
 * F3 Drizzle cutover: the canonical Aurora Query DSL uses `and`/`or` as plain
 * string keys (never `[Operator.and]` computed brackets) and every leaf
 * comparison as an operator OBJECT (`{ eq: value }`), never a bare scalar.
 */
import { QueryDslValidator } from '@aurorajs.dev/core-back';
import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { ReportingPaginateReportsFavoritesService } from '@app/reporting/report-favorite/index.js';

import { ReportingPaginateReportsFavoritesHandler } from './reporting-paginate-reports-favorites.handler.js';

const JWT_ACCOUNT_ID = 'aaaaaaaa-0000-4000-8000-000000000001';
const ATTACKER_ACCOUNT_ID = 'aaaaaaaa-0000-4000-8000-000000000002';

const makeAccount = (id = JWT_ACCOUNT_ID) => ({
  id,
  dTenants: ['tenant-A'],
  dPermissions: { all: ['reporting.reportFavorite.get'] },
});

describe('ReportingPaginateReportsFavoritesHandler', () => {
  let handler: ReportingPaginateReportsFavoritesHandler;

  const mockPaginateService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReportingPaginateReportsFavoritesHandler,
        { provide: ReportingPaginateReportsFavoritesService, useValue: mockPaginateService },
      ],
    }).compile();

    handler = moduleRef.get(ReportingPaginateReportsFavoritesHandler);
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 1: no client-supplied WHERE at all — must still be scoped to
  // currentAccount.id, not paginate through everyone's favorites.
  // ────────────────────────────────────────────────────────────────────────
  it('scopes the query to currentAccount.id when the client sends no where clause', async () => {
    const account = makeAccount(JWT_ACCOUNT_ID);
    mockPaginateService.main.mockResolvedValue({ items: [], total: 0 });

    await handler.main(undefined, undefined, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    expect(mockPaginateService.main).toHaveBeenCalledWith(
      expect.objectContaining({ where: { accountId: { eq: JWT_ACCOUNT_ID } } }),
      undefined,
      expect.anything(),
    );

    // ANTI-THEATER: feed the exact shape through the REAL validator.
    const [calledWith] = mockPaginateService.main.mock.calls[0];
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
    mockPaginateService.main.mockResolvedValue({ items: [], total: 0 });

    await handler.main({ where: { accountId: { eq: ATTACKER_ACCOUNT_ID } } } as any, undefined, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    const [scopedQueryStatement] = mockPaginateService.main.mock.calls[0];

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

    expect(mockPaginateService.main).not.toHaveBeenCalled();
  });
});
