/**
 * Unit tests for ReportingToggleReportFavoriteReportHandler.
 *
 * Spec scenarios covered:
 *   - "Toggle creates a favorite row on first call"
 *   - "Toggle removes favorite on second call"
 *   - "Client payload accountId is ignored" (accountId from @CurrentAccount only)
 *   - "Favorites are account-isolated"
 *
 * BR-REPORT-FAVORITE: accountId ALWAYS from currentAccount, NEVER from payload.
 */
import { Test } from '@nestjs/testing';

import { ReportingToggleReportFavoriteReportHandler } from './reporting-toggle-report-favorite-report.handler';

// ──────────────────────────────────────────────────────────────────────────────
// Stubs
// ──────────────────────────────────────────────────────────────────────────────

const makeAccount = (id = 'account-uuid-1') => ({
  id,
  dTenants: ['tenant-A'],
  // Uses the seeded CRUD permission (custom per-op strings are not seeded by catalyst generate)
  dPermissions: { all: ['reporting.report.get'] },
});

describe('ReportingToggleReportFavoriteReportHandler', () => {
  let handler: ReportingToggleReportFavoriteReportHandler;

  const mockFindFavoriteService = { main: jest.fn() };
  const mockCreateFavoriteService = { main: jest.fn() };
  const mockDeleteFavoriteService = { main: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReportingToggleReportFavoriteReportHandler,
        {
          provide: 'REPORTING_FIND_REPORT_FAVORITE_SERVICE',
          useValue: mockFindFavoriteService,
        },
        {
          provide: 'REPORTING_CREATE_REPORT_FAVORITE_SERVICE',
          useValue: mockCreateFavoriteService,
        },
        {
          provide: 'REPORTING_DELETE_REPORT_FAVORITE_SERVICE',
          useValue: mockDeleteFavoriteService,
        },
      ],
    }).compile();

    handler = moduleRef.get(ReportingToggleReportFavoriteReportHandler);
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 1: Toggle creates a favorite row on first call
  // ────────────────────────────────────────────────────────────────────────
  it('creates a favorite row when no existing row is found (first call)', async () => {
    const account = makeAccount();
    mockFindFavoriteService.main.mockResolvedValue(null);

    await handler.main({ reportId: 'report-uuid-1' } as any, undefined, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    expect(mockCreateFavoriteService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        reportId: 'report-uuid-1',
        accountId: account.id,
        isFavorite: true,
      }),
      expect.anything(),
    );
    expect(mockDeleteFavoriteService.main).not.toHaveBeenCalled();
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 2: Toggle removes the row on second call
  // ────────────────────────────────────────────────────────────────────────
  it('deletes the favorite row when an existing row is found (second call)', async () => {
    const account = makeAccount();
    const existingFavorite = {
      reportId: 'report-uuid-1',
      accountId: account.id,
      isFavorite: true,
    };
    mockFindFavoriteService.main.mockResolvedValue(existingFavorite);

    await handler.main({ reportId: 'report-uuid-1' } as any, undefined, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    expect(mockDeleteFavoriteService.main).toHaveBeenCalled();
    expect(mockCreateFavoriteService.main).not.toHaveBeenCalled();
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 3: Client payload accountId is ignored (BR-REPORT-FAVORITE)
  // ────────────────────────────────────────────────────────────────────────
  it('ignores accountId from the payload and uses currentAccount.id (BR-REPORT-FAVORITE)', async () => {
    const account = makeAccount('jwt-account-id');
    mockFindFavoriteService.main.mockResolvedValue(null);

    await handler.main(
      {
        reportId: 'report-uuid-1',
        accountId: 'attacker-account-id', // should be silently ignored
      } as any,
      undefined,
      {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
        currentAccount: account,
      } as any,
    );

    expect(mockCreateFavoriteService.main).toHaveBeenCalledWith(
      expect.objectContaining({ accountId: 'jwt-account-id' }),
      expect.anything(),
    );
    expect(mockCreateFavoriteService.main).not.toHaveBeenCalledWith(
      expect.objectContaining({ accountId: 'attacker-account-id' }),
      expect.anything(),
    );
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 4: Favorites are account-isolated
  // The find service receives a flat QueryStatement { where: { reportId, accountId } }
  // (NOT double-wrapped as { queryStatement: { where: ... } }).
  // This test FAILS if the find call is double-wrapped (IDOR bug: lookup becomes
  // unscoped when QueryStatement is improperly nested).
  // ────────────────────────────────────────────────────────────────────────
  it('passes flat QueryStatement to findFavoriteService scoped to currentAccount.id', async () => {
    const accountB = makeAccount('account-B');

    // No existing favorite for accountB
    mockFindFavoriteService.main.mockResolvedValue(null);

    await handler.main({ reportId: 'r1' } as any, undefined, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: accountB,
    } as any);

    // The lookup must be a flat QueryStatement scoped to accountB's id.
    // A double-wrapped { queryStatement: { where } } does NOT have a top-level `where`
    // key and would therefore return all rows regardless of accountId (IDOR).
    expect(mockFindFavoriteService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ accountId: 'account-B', reportId: 'r1' }),
      }),
      undefined,
      expect.objectContaining({ currentAccount: expect.objectContaining({ id: 'account-B' }) }),
    );
    // Creates for accountB (not some other id)
    expect(mockCreateFavoriteService.main).toHaveBeenCalledWith(
      expect.objectContaining({ accountId: 'account-B' }),
      expect.objectContaining({ currentAccount: expect.objectContaining({ id: 'account-B' }) }),
    );
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 5: Delete is scoped to currentAccount (not just reportId alone)
  // This FAILS if the delete WHERE clause only contains reportId.
  // ────────────────────────────────────────────────────────────────────────
  it('delete WHERE clause includes both reportId AND accountId (not reportId alone)', async () => {
    const account = makeAccount('jwt-account-id');
    const existingFavorite = { reportId: 'r1', accountId: account.id, isFavorite: true };
    mockFindFavoriteService.main.mockResolvedValue(existingFavorite);

    await handler.main({ reportId: 'r1' } as any, undefined, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    // Delete MUST include accountId — otherwise it could delete another account's favorite
    expect(mockDeleteFavoriteService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          reportId: 'r1',
          accountId: 'jwt-account-id',
        }),
      }),
      undefined,
      expect.objectContaining({
        currentAccount: expect.objectContaining({ id: 'jwt-account-id' }),
      }),
    );
  });
});
