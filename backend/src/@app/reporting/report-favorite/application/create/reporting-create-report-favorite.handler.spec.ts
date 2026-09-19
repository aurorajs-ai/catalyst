/**
 * Unit tests for ReportingCreateReportFavoriteHandler.
 *
 * BR-REPORT-FAVORITE: accountId ALWAYS from currentAccount, NEVER from payload.
 * The DTO doc comment (reporting-create-report-favorite.dto.ts) states this
 * explicitly, but the generated handler was passing `payload` straight through
 * — this test fails against that bug and passes once accountId is overridden.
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

import {
  ReportingCreateReportFavoriteService,
  ReportingFindReportFavoriteByIdService,
} from '@app/reporting/report-favorite/index.js';

import { ReportingCreateReportFavoriteHandler } from './reporting-create-report-favorite.handler.js';

const REPORT_ID = 'aaaaaaaa-0000-4000-8000-000000000011';
const JWT_ACCOUNT_ID = 'aaaaaaaa-0000-4000-8000-000000000001';
const ATTACKER_ACCOUNT_ID = 'aaaaaaaa-0000-4000-8000-000000000002';

const makeAccount = (id = JWT_ACCOUNT_ID) => ({
  id,
  dTenants: ['tenant-A'],
  dPermissions: { all: ['reporting.reportFavorite.create'] },
});

describe('ReportingCreateReportFavoriteHandler', () => {
  let handler: ReportingCreateReportFavoriteHandler;

  const mockEventEmitter = { emit: vi.fn() };
  const mockCreateService = { main: vi.fn() };
  const mockFindByIdService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReportingCreateReportFavoriteHandler,
        { provide: EventEmitter2, useValue: mockEventEmitter },
        { provide: ReportingCreateReportFavoriteService, useValue: mockCreateService },
        { provide: ReportingFindReportFavoriteByIdService, useValue: mockFindByIdService },
      ],
    }).compile();

    handler = moduleRef.get(ReportingCreateReportFavoriteHandler);
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 1: Client payload accountId is ignored (BR-REPORT-FAVORITE).
  // This FAILS against the bug: the handler passed `payload` straight through,
  // so an attacker-supplied accountId reached the create service unchanged.
  // ────────────────────────────────────────────────────────────────────────
  it('overrides payload.accountId with currentAccount.id, ignoring the client-supplied value', async () => {
    const account = makeAccount(JWT_ACCOUNT_ID);
    mockFindByIdService.main.mockResolvedValue({ reportId: REPORT_ID, accountId: account.id });

    await handler.main(
      { reportId: REPORT_ID, accountId: ATTACKER_ACCOUNT_ID, isFavorite: true } as any,
      { timezone: 'UTC', repositoryOptions: { auditing: null }, currentAccount: account } as any,
    );

    expect(mockCreateService.main).toHaveBeenCalledWith(
      expect.objectContaining({ accountId: JWT_ACCOUNT_ID }),
      expect.anything(),
    );
    expect(mockCreateService.main).not.toHaveBeenCalledWith(
      expect.objectContaining({ accountId: ATTACKER_ACCOUNT_ID }),
      expect.anything(),
    );
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 2: No currentAccount → fail closed with UnauthorizedException.
  // ────────────────────────────────────────────────────────────────────────
  it('throws UnauthorizedException when currentAccount is absent', async () => {
    await expect(
      handler.main(
        { reportId: REPORT_ID, accountId: ATTACKER_ACCOUNT_ID, isFavorite: true } as any,
        {
          timezone: 'UTC',
          repositoryOptions: { auditing: null },
        } as any,
      ),
    ).rejects.toThrow(UnauthorizedException);

    expect(mockCreateService.main).not.toHaveBeenCalled();
  });
});
