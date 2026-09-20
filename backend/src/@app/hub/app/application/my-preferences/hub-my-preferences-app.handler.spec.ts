/**
 * TDD spec for HubMyPreferencesAppHandler.
 *
 * Business rules tested:
 *   1. Returns only the caller's preference rows (scoped to currentAccount.id).
 *   2. Each row carries appId + isFavorite + x + y (sort removed — (x, y) is the sole position state).
 *   3. Returns an empty array (not an error) when the account has no preferences.
 *   4. Two different accounts each get only their own rows.
 *
 * Dependency-isolation mocking: same vi.mock pattern as hub-create-app.handler.spec.ts.
 */

vi.mock('@api/graphql.js', () => ({}));
vi.mock('@app/hub/app/index.js', () => ({}));
vi.mock('@app/hub/app/domain/index.js', () => ({}));
vi.mock('@app/hub/app-account/index.js', () => ({
  HubGetAppsAccountsService: class HubGetAppsAccountsService {},
}));
vi.mock('@aurorajs.dev/core-back', () => ({
  ApplySchema: () => (_t: unknown, _k: unknown, d: unknown) => d,
  EmitEvent: () => (_t: unknown, _k: unknown, d: unknown) => d,
  HandlerMeta: class {},
  CurrentAccount: () => (_t: unknown, _k: unknown) => {},
}));

import { HubGetAppsAccountsService } from '@app/hub/app-account/index.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import { HubMyPreferencesAppHandler } from './hub-my-preferences-app.handler.js';

const ACCOUNT_ID_A = 'acc-AAAA-0000-0000-000000000001';
const ACCOUNT_ID_B = 'acc-BBBB-0000-0000-000000000002';
const APP_ID_1 = 'app-0001-0000-0000-000000000001';
const APP_ID_2 = 'app-0002-0000-0000-000000000002';

function makePrefRow(
  accountId: string,
  appId: string,
  isFavorite: boolean,
  x: number | null,
  y: number | null,
): Record<string, unknown> {
  return { accountId, appId, isFavorite, x, y };
}

describe('HubMyPreferencesAppHandler', () => {
  let handler: HubMyPreferencesAppHandler;

  const getService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        HubMyPreferencesAppHandler,
        { provide: HubGetAppsAccountsService, useValue: getService },
        { provide: EventEmitter2, useValue: eventEmitter },
      ],
    }).compile();

    handler = moduleRef.get(HubMyPreferencesAppHandler);
  });

  it('returns only the preference rows belonging to currentAccount.id', async () => {
    const rows = [
      makePrefRow(ACCOUNT_ID_A, APP_ID_1, true, 0, 0),
      makePrefRow(ACCOUNT_ID_A, APP_ID_2, false, 1, 2),
    ];
    getService.main.mockResolvedValue(rows);

    const currentAccount = { id: ACCOUNT_ID_A };
    const result = await handler.main(currentAccount as any);

    const queryArg = getService.main.mock.calls[0][0];
    expect(queryArg).toMatchObject({
      where: expect.objectContaining({ accountId: { eq: ACCOUNT_ID_A } }),
    });
    expect(result).toHaveLength(2);
  });

  it('returns rows with the expected shape: appId + isFavorite + x + y (no sort)', async () => {
    const rows = [makePrefRow(ACCOUNT_ID_A, APP_ID_1, true, 3, 0)];
    getService.main.mockResolvedValue(rows);

    const currentAccount = { id: ACCOUNT_ID_A };
    const result = await handler.main(currentAccount as any);

    // x/y are the sole position state — sort must NOT appear in the return shape
    expect(result[0]).toMatchObject({ appId: APP_ID_1, isFavorite: true, x: 3, y: 0 });
    expect((result[0] as any).sort).toBeUndefined();
  });

  it('returns an empty array (not an error) when the account has no preferences', async () => {
    getService.main.mockResolvedValue([]);

    const currentAccount = { id: ACCOUNT_ID_A };
    const result = await handler.main(currentAccount as any);

    expect(result).toEqual([]);
  });

  it('scopes the query to currentAccount.id so account B never receives account A rows', async () => {
    const rowsA = [makePrefRow(ACCOUNT_ID_A, APP_ID_1, true, 0, 0)];
    const rowsB = [makePrefRow(ACCOUNT_ID_B, APP_ID_2, false, null, null)];

    getService.main.mockResolvedValueOnce(rowsA).mockResolvedValueOnce(rowsB);

    const resultA = await handler.main({ id: ACCOUNT_ID_A } as any);
    const resultB = await handler.main({ id: ACCOUNT_ID_B } as any);

    expect(getService.main.mock.calls[0][0]).toMatchObject({
      where: expect.objectContaining({ accountId: { eq: ACCOUNT_ID_A } }),
    });
    expect(getService.main.mock.calls[1][0]).toMatchObject({
      where: expect.objectContaining({ accountId: { eq: ACCOUNT_ID_B } }),
    });

    expect(resultA).toHaveLength(1);
    expect(resultB).toHaveLength(1);

    const aIds = resultA.map((r: any) => r.appId);
    const bIds = resultB.map((r: any) => r.appId);
    expect(aIds).not.toEqual(expect.arrayContaining(bIds));
  });

  // ─── ITEM 1 (F3 security review, S1 MEDIUM): Aurora Query DSL leaf shape ──
  //
  // QueryDslValidator.validate() default-denies a bare Sequelize-style
  // shorthand `{ accountId: 'x' }` — every comparison must be an operator
  // object (`{ eq: 'x' }`). getService is mocked above, so that runtime
  // failure is invisible unless the exact `where` shape is fed through the
  // REAL validator here. `@aurorajs.dev/core-back` is vi.mock'd at the top
  // of this file for dependency isolation, so the real validator is
  // pulled via importActual.
  it('builds a where clause the real QueryDslValidator accepts', async () => {
    const { QueryDslValidator } =
      await vi.importActual<typeof import('@aurorajs.dev/core-back')>('@aurorajs.dev/core-back');
    getService.main.mockResolvedValue([]);

    await handler.main({ id: ACCOUNT_ID_A } as any);

    const [calledWith] = getService.main.mock.calls[0];
    expect(() => QueryDslValidator.validate(calledWith)).not.toThrow();
  });
});
