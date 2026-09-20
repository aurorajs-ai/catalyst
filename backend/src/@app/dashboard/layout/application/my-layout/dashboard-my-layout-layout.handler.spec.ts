/**
 * TDD spec for DashboardMyLayoutLayoutHandler.
 *
 * Business rules tested:
 *   1. Resolves accountId exclusively from the @CurrentAccount() principal
 *      (the parameter passed in) — never from a cross-BC iam read.
 *   2. Returns the layout that belongs to the given account (with items).
 *   3. Returns null when no layout exists for that account (not an error).
 *   4. Two different accounts each get only their own layout.
 *
 * Dependency-isolation mocking: mock heavy modules this unit test does not need.
 */

vi.mock('@api/graphql.js', () => ({}));
vi.mock('@api/dashboard/layout/index.js', () => ({}));
vi.mock('@app/dashboard/layout/application/find/dashboard-find-layout.service.js', () => ({
  DashboardFindLayoutService: class DashboardFindLayoutService {},
}));
vi.mock('@aurorajs.dev/core-back', () => ({
  ApplySchema: () => (_t: unknown, _k: unknown, d: unknown) => d,
  EmitEvent: () => (_t: unknown, _k: unknown, d: unknown) => d,
  Format: () => (_t: unknown, _k: unknown, d: unknown) => d,
  HandlerMeta: class {},
  CurrentAccount: () => (_t: unknown, _k: unknown) => {},
}));

import { DashboardFindLayoutService } from '@app/dashboard/layout/application/find/dashboard-find-layout.service.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import { DashboardMyLayoutLayoutHandler } from './dashboard-my-layout-layout.handler.js';

const ACCOUNT_ID_A = 'acc-AAAA-0000-0000-000000000001';
const ACCOUNT_ID_B = 'acc-BBBB-0000-0000-000000000002';
const LAYOUT_ID_A = 'layout-0001-0000-0000-000000000001';
const LAYOUT_ID_B = 'layout-0002-0000-0000-000000000002';

function makeLayout(id: string, accountId: string, items: unknown[] = []): Record<string, unknown> {
  return { id, accountId, roleId: null, name: 'My dashboard', items };
}

describe('DashboardMyLayoutLayoutHandler', () => {
  let handler: DashboardMyLayoutLayoutHandler;

  const findLayoutService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        DashboardMyLayoutLayoutHandler,
        { provide: DashboardFindLayoutService, useValue: findLayoutService },
        { provide: EventEmitter2, useValue: eventEmitter },
      ],
    }).compile();

    handler = moduleRef.get(DashboardMyLayoutLayoutHandler);
  });

  it('queries the repository scoped to the provided accountId', async () => {
    findLayoutService.main.mockResolvedValue(makeLayout(LAYOUT_ID_A, ACCOUNT_ID_A));

    await handler.main(ACCOUNT_ID_A);

    const queryArg = findLayoutService.main.mock.calls[0][0];
    // Aurora Query DSL: leaf comparisons, no Operator enum keys; the items child
    // loads via the relations block, never a Sequelize include.
    expect(queryArg).not.toHaveProperty('include');
    expect(queryArg).toMatchObject({
      where: expect.objectContaining({
        accountId: { eq: ACCOUNT_ID_A },
      }),
      relations: { items: true },
    });
  });

  it('restricts the query to per-user layouts (roleId IS NULL) — defense in depth', async () => {
    findLayoutService.main.mockResolvedValue(makeLayout(LAYOUT_ID_A, ACCOUNT_ID_A));

    await handler.main(ACCOUNT_ID_A);

    const queryArg = findLayoutService.main.mock.calls[0][0];
    // A role-template layout (roleId set) must NOT leak into a user's read; the where clause
    // pins roleId to null so it aligns with save-my-layout and the future role story.
    // BR-DASHBOARD-LAYOUT-001 (account XOR role): a principal's read pins
    // roleId IS NULL so role-template layouts never leak into a user's read.
    expect(queryArg.where).toMatchObject({
      roleId: { isNull: true },
    });
  });

  it('returns the layout with items when one exists for the account', async () => {
    const items = [{ id: 'item-1', widgetId: 'hub.launcher', x: 0, y: 0, cols: 4, rows: 2 }];
    findLayoutService.main.mockResolvedValue(makeLayout(LAYOUT_ID_A, ACCOUNT_ID_A, items));

    const result = await handler.main(ACCOUNT_ID_A);

    expect(result).toMatchObject({ id: LAYOUT_ID_A, accountId: ACCOUNT_ID_A });
    expect((result as any).items).toHaveLength(1);
  });

  it('returns null when no layout exists for the account (not an error)', async () => {
    findLayoutService.main.mockResolvedValue(null);

    const result = await handler.main(ACCOUNT_ID_A);

    expect(result).toBeNull();
  });

  it('scopes the query so account B cannot receive account A layout', async () => {
    findLayoutService.main
      .mockResolvedValueOnce(makeLayout(LAYOUT_ID_A, ACCOUNT_ID_A))
      .mockResolvedValueOnce(makeLayout(LAYOUT_ID_B, ACCOUNT_ID_B));

    await handler.main(ACCOUNT_ID_A);
    await handler.main(ACCOUNT_ID_B);

    const queryA = findLayoutService.main.mock.calls[0][0];
    const queryB = findLayoutService.main.mock.calls[1][0];

    expect(queryA.where).toMatchObject({ accountId: { eq: ACCOUNT_ID_A } });
    expect(queryB.where).toMatchObject({ accountId: { eq: ACCOUNT_ID_B } });
  });
});
