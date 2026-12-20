/**
 * Unit tests for ReportingDeleteReportsFavoritesHandler (bulk delete).
 *
 * BR-REPORT-FAVORITE: accountId ALWAYS from currentAccount, NEVER from a
 * client-supplied filter. The generated scaffold forwarded the client
 * `queryStatement` straight to the get/delete services with no account
 * scoping — an IDOR: an authenticated caller could delete ANY account's
 * favorites by crafting a `queryStatement.where` that matches them (or an
 * empty/omitted where matching everyone). This test fails against that bug
 * and passes once the handler merges `accountId` (from
 * handlerMeta.currentAccount.id) into the WHERE clause sent to both services.
 *
 * F3 Drizzle cutover: the canonical Aurora Query DSL uses `and`/`or` as plain
 * string keys (never `[Operator.and]` computed brackets) and every leaf
 * comparison as an operator OBJECT (`{ eq: value }`), never a bare scalar.
 */
import { QueryDslValidator } from '@aurorajs.dev/core-back';
import { UnauthorizedException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';

import {
  ReportingDeleteReportsFavoritesService,
  ReportingGetReportsFavoritesService,
} from '@app/reporting/report-favorite/index.js';

import { ReportingDeleteReportsFavoritesHandler } from './reporting-delete-reports-favorites.handler.js';

const JWT_ACCOUNT_ID = 'aaaaaaaa-0000-4000-8000-000000000001';
const ATTACKER_ACCOUNT_ID = 'aaaaaaaa-0000-4000-8000-000000000002';

const makeAccount = (id = JWT_ACCOUNT_ID) => ({
  id,
  dTenants: ['tenant-A'],
  dPermissions: { all: ['reporting.reportFavorite.delete'] },
});

describe('ReportingDeleteReportsFavoritesHandler', () => {
  let handler: ReportingDeleteReportsFavoritesHandler;

  const mockEventEmitter = { emit: vi.fn() };
  const mockDeleteService = { main: vi.fn() };
  const mockGetService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReportingDeleteReportsFavoritesHandler,
        { provide: EventEmitter2, useValue: mockEventEmitter },
        { provide: ReportingDeleteReportsFavoritesService, useValue: mockDeleteService },
        { provide: ReportingGetReportsFavoritesService, useValue: mockGetService },
      ],
    }).compile();

    handler = moduleRef.get(ReportingDeleteReportsFavoritesHandler);
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 1: no client-supplied WHERE at all — must still be scoped to
  // currentAccount.id, not delete/get everyone's favorites.
  // ────────────────────────────────────────────────────────────────────────
  it('scopes the query to currentAccount.id when the client sends no where clause', async () => {
    const account = makeAccount(JWT_ACCOUNT_ID);
    mockGetService.main.mockResolvedValue([]);

    await handler.main(undefined, undefined, {
      timezone: 'UTC',
      currentAccount: account,
    } as any);

    expect(mockGetService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ accountId: { eq: JWT_ACCOUNT_ID } }),
      }),
      expect.anything(),
      expect.anything(),
    );
    // The read forwards only the constraint keys that are present: none here. Strict, because
    // toHaveBeenCalledWith would also accept `{ where: undefined }`, which the validator rejects.
    expect(mockGetService.main.mock.calls[0][1]).toStrictEqual({});
    expect(mockDeleteService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ accountId: { eq: JWT_ACCOUNT_ID } }),
      }),
      undefined,
      expect.anything(),
    );

    // ANTI-THEATER: feed the exact shape through the REAL validator.
    const [getCalledWith] = mockGetService.main.mock.calls[0];
    const [deleteCalledWith] = mockDeleteService.main.mock.calls[0];
    expect(() => QueryDslValidator.validate(getCalledWith)).not.toThrow();
    expect(() => QueryDslValidator.validate(deleteCalledWith)).not.toThrow();
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 2: a hostile client-supplied where (e.g. targeting another
  // account's reportId) is combined with — never replaces — the
  // currentAccount.id scope, so it cannot escape the account boundary.
  // ────────────────────────────────────────────────────────────────────────
  it('merges (does not replace) a client-supplied where with currentAccount.id scoping', async () => {
    const account = makeAccount(JWT_ACCOUNT_ID);
    mockGetService.main.mockResolvedValue([]);

    await handler.main({ where: { accountId: { eq: ATTACKER_ACCOUNT_ID } } } as any, undefined, {
      timezone: 'UTC',
      currentAccount: account,
    } as any);

    const [scopedQueryStatement] = mockDeleteService.main.mock.calls[0];

    // EXACT structural assertion on the `and` combinator — the client's
    // where must be AND-ed with currentAccount.id, never OR-ed (which would let
    // the hostile accountId alone satisfy the predicate and escape the scope).
    // A loose `toContain`/`not.toHaveBeenCalledWith` pair does NOT catch an
    // `and` → `or` mutation in the handler; this does.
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
      } as any),
    ).rejects.toThrow(UnauthorizedException);

    expect(mockGetService.main).not.toHaveBeenCalled();
    expect(mockDeleteService.main).not.toHaveBeenCalled();
  });
});
