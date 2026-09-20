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

import { ReportingFindReportFavoriteByIdService } from '@app/reporting/report-favorite/index.js';

import { ReportingFindReportFavoriteByIdHandler } from './reporting-find-report-favorite-by-id.handler.js';

const REPORT_ID = 'aaaaaaaa-0000-4000-8000-000000000011';
const JWT_ACCOUNT_ID = 'aaaaaaaa-0000-4000-8000-000000000001';

const makeAccount = (id = JWT_ACCOUNT_ID) => ({
  id,
  dTenants: ['tenant-A'],
  dPermissions: { all: ['reporting.reportFavorite.get'] },
});

describe('ReportingFindReportFavoriteByIdHandler', () => {
  let handler: ReportingFindReportFavoriteByIdHandler;

  const mockFindByIdService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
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

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 4 (IDOR contract): a client-supplied `constraint` cannot widen or
  // override the accountId anchor.
  //
  // The composite key (reportId, accountId) is threaded to the service as TWO
  // SEPARATE positional arguments — `main(reportId, accountId, constraint,
  // handlerMeta)` — never merged from `constraint`. This test proves that
  // shape: even when the caller's `constraint` argument carries its OWN
  // `accountId` operator node (as if trying to smuggle a different account
  // into the lookup), the positional accountId passed to the service is still
  // exactly `currentAccount.id`, and the hostile `constraint` value reaches
  // the service completely unmodified (opaque pass-through) rather than being
  // inspected/merged by the handler.
  //
  // What this test does NOT prove: that `DrizzleCatalystRepository.findById()`
  // combining `constraint.where` with the positional `findArguments` under
  // AND (never OR, never replace) actually holds. That merge behavior lives in
  // `DrizzleCriteria.mergeQueryConstraintStatement` (@aurorajs.dev/core-back) and is
  // covered once, centrally, by
  // `packages/core-back/src/infrastructure/persistence/drizzle/drizzle.criteria.spec.ts`
  // ("mergeQueryConstraintStatement ANDs query + constraint") — re-asserting
  // AND-only-merge here, against a MOCKED `findByIdService`, would be a
  // tautology (the mock has no merge logic to break).
  // ────────────────────────────────────────────────────────────────────────
  it('forwards a client-supplied constraint opaquely — it cannot substitute the positional accountId anchor', async () => {
    const account = makeAccount(JWT_ACCOUNT_ID);
    mockFindByIdService.main.mockResolvedValue({ reportId: REPORT_ID, accountId: account.id });

    const hostileConstraint = {
      where: { accountId: { eq: 'attacker-account-id' } },
    } as any;

    await handler.main(REPORT_ID, hostileConstraint, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    // Positional arg 2 (accountId) is ALWAYS currentAccount.id — a hostile
    // constraint has no channel to change it, because it is not read from
    // `constraint` at all.
    expect(mockFindByIdService.main).toHaveBeenCalledWith(
      REPORT_ID,
      JWT_ACCOUNT_ID,
      hostileConstraint,
      expect.anything(),
    );
    expect(mockFindByIdService.main).not.toHaveBeenCalledWith(
      REPORT_ID,
      'attacker-account-id',
      expect.anything(),
      expect.anything(),
    );
  });
});
