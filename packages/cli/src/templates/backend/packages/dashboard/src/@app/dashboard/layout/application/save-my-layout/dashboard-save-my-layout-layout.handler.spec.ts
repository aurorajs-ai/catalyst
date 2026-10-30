/**
 * TDD spec for DashboardSaveMyLayoutLayoutHandler + assertXorOwner guard.
 *
 * Business rules tested:
 *   BR-DASHBOARD-LAYOUT-001 — accountId XOR roleId invariant:
 *     1. Accepts account-only (accountId set, roleId null)  → guard passes.
 *     2. Rejects both-set (accountId AND roleId present)    → BadRequestException.
 *     3. Rejects neither-set (both absent/null/empty)       → BadRequestException.
 *
 *   Security — IDOR (the bug this fix closes):
 *     The layout the items are written to MUST be resolved on the server from the
 *     @CurrentAccount() principal (find WHERE accountId = principal AND roleId null).
 *     The client-supplied `payload.id` MUST NOT be used as the layout key — otherwise
 *     a caller could delete/overwrite ANOTHER account's layout by sending its id.
 *
 *   Upsert:
 *     When no layout exists for the principal, the handler CREATES one (server id),
 *     then writes items to it. Existing layout → reuse its id, never the wire id.
 *
 *   Item integrity:
 *     Items are persisted through DashboardCreateLayoutItemHandler.main (so @ApplySchema
 *     runs); smallint geometry is range-validated and the item count is capped (DoS).
 *
 * Dependency-isolation mocking: mock heavy modules this unit test does not need.
 */

vi.mock('@api/graphql.js', () => ({}));
vi.mock('@api/dashboard/layout/index.js', () => ({}));
vi.mock('@app/dashboard/layout/application/find/dashboard-find-layout.service.js', () => ({
  DashboardFindLayoutService: class DashboardFindLayoutService {},
}));
vi.mock('@app/dashboard/layout/application/create/dashboard-create-layout.service.js', () => ({
  DashboardCreateLayoutService: class DashboardCreateLayoutService {},
}));
vi.mock('@app/dashboard/layout-item/index.js', () => ({
  DashboardCreateLayoutItemHandler: class DashboardCreateLayoutItemHandler {},
  DashboardGetLayoutItemsService: class DashboardGetLayoutItemsService {},
  DashboardDeleteLayoutItemByIdService: class DashboardDeleteLayoutItemByIdService {},
}));
vi.mock('@aurorajs.dev/core-back', () => ({
  ApplySchema: () => (_t: unknown, _k: unknown, d: unknown) => d,
  EmitEvent: () => (_t: unknown, _k: unknown, d: unknown) => d,
  HandlerMeta: class {},
  CurrentAccount: () => (_t: unknown, _k: unknown) => {},
  Operator: { eq: '[eq]', is: '[is]' },
  uuid: () => 'server-generated-uuid',
}));

import {
  DashboardCreateLayoutItemHandler,
  DashboardDeleteLayoutItemByIdService,
  DashboardGetLayoutItemsService,
} from '@app/dashboard/layout-item/index.js';
import { DashboardCreateLayoutService } from '@app/dashboard/layout/application/create/dashboard-create-layout.service.js';
import { DashboardFindLayoutService } from '@app/dashboard/layout/application/find/dashboard-find-layout.service.js';
import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import {
  DashboardSaveMyLayoutLayoutHandler,
  assertXorOwner,
} from './dashboard-save-my-layout-layout.handler.js';

const SERVER_LAYOUT_ID = 'layout-OWNED-0000-0000-000000000001';
const FOREIGN_LAYOUT_ID = 'layout-VICTIM-0000-0000-00000000ffff';
const ACCOUNT_ID = 'acc-AAAA-0000-0000-000000000001';
const ROLE_ID = 'role-BBBB-0000-0000-000000000001';

// Structural mirror of DashboardSaveMyLayoutItemInput. Defined locally because
// '@api/graphql' is vi.mock'd to {} at runtime, so a named import from it is unsafe;
// the shape matches the generated interface (id, widgetId, x, y, cols, rows, sort?).
type SaveMyLayoutItem = {
  id: string;
  widgetId: string;
  x: number;
  y: number;
  cols: number;
  rows: number;
  sort?: number | null;
  config?: unknown;
};

function validItem(over: Partial<SaveMyLayoutItem> = {}): SaveMyLayoutItem {
  return {
    id: 'item-1',
    widgetId: 'hub.launcher',
    x: 0,
    y: 0,
    cols: 4,
    rows: 2,
    sort: null,
    ...over,
  };
}

// ── assertXorOwner unit tests (guard logic in isolation) ─────────────────────

describe('assertXorOwner — BR-DASHBOARD-LAYOUT-001 XOR guard', () => {
  it('does not throw when accountId is set and roleId is null (account-only)', () => {
    expect(() => assertXorOwner(ACCOUNT_ID, null)).not.toThrow();
  });

  it('does not throw when roleId is set and accountId is null (role-only / future template)', () => {
    expect(() => assertXorOwner(null, ROLE_ID)).not.toThrow();
  });

  it('throws BadRequestException when both accountId and roleId are set', () => {
    expect(() => assertXorOwner(ACCOUNT_ID, ROLE_ID)).toThrow(BadRequestException);
  });

  it('throws BadRequestException when both accountId and roleId are null', () => {
    expect(() => assertXorOwner(null, null)).toThrow(BadRequestException);
  });

  it('throws BadRequestException when both are empty strings', () => {
    expect(() => assertXorOwner('', '')).toThrow(BadRequestException);
  });
});

// ── Handler integration tests ────────────────────────────────────────────────

describe('DashboardSaveMyLayoutLayoutHandler', () => {
  let handler: DashboardSaveMyLayoutLayoutHandler;

  const findLayoutService = { main: vi.fn() };
  const createLayoutService = { main: vi.fn() };
  const createLayoutItemHandler = { main: vi.fn() };
  const getLayoutItemsService = { main: vi.fn() };
  const deleteLayoutItemByIdService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        DashboardSaveMyLayoutLayoutHandler,
        { provide: DashboardFindLayoutService, useValue: findLayoutService },
        { provide: DashboardCreateLayoutService, useValue: createLayoutService },
        { provide: DashboardCreateLayoutItemHandler, useValue: createLayoutItemHandler },
        { provide: DashboardGetLayoutItemsService, useValue: getLayoutItemsService },
        { provide: DashboardDeleteLayoutItemByIdService, useValue: deleteLayoutItemByIdService },
        { provide: EventEmitter2, useValue: eventEmitter },
      ],
    }).compile();

    handler = moduleRef.get(DashboardSaveMyLayoutLayoutHandler);
  });

  it('resolves the layout for the principal scoped by accountId (not the wire id)', async () => {
    findLayoutService.main.mockResolvedValue({
      id: SERVER_LAYOUT_ID,
      accountId: ACCOUNT_ID,
      roleId: null,
    });
    getLayoutItemsService.main.mockResolvedValue([]);

    await handler.main(ACCOUNT_ID, {
      id: FOREIGN_LAYOUT_ID,
      name: 'My dashboard',
      items: [validItem()],
    });

    const queryArg = findLayoutService.main.mock.calls[0][0];
    expect(queryArg.where).toMatchObject({
      accountId: expect.objectContaining({ eq: ACCOUNT_ID }),
      // BR-DASHBOARD-LAYOUT-001: the per-user path always scopes to roleId IS NULL —
      // otherwise a template layout (roleId set) for the same accountId could match.
      roleId: expect.objectContaining({ isNull: true }),
    });
  });

  it('SECURITY/IDOR: never reads or writes the wire id; items are bound to the server-resolved layout id', async () => {
    // Principal owns SERVER_LAYOUT_ID. Attacker sends FOREIGN_LAYOUT_ID (a victim's layout id).
    findLayoutService.main.mockResolvedValue({
      id: SERVER_LAYOUT_ID,
      accountId: ACCOUNT_ID,
      roleId: null,
    });
    getLayoutItemsService.main.mockResolvedValue([]);
    createLayoutItemHandler.main.mockResolvedValue(undefined);

    await handler.main(ACCOUNT_ID, {
      id: FOREIGN_LAYOUT_ID,
      name: 'My dashboard',
      items: [validItem()],
    });

    // existing-items lookup must target the OWNED layout, not the foreign wire id
    const getQuery = getLayoutItemsService.main.mock.calls[0][0];
    expect(getQuery.where).toMatchObject({
      layoutId: expect.objectContaining({ eq: SERVER_LAYOUT_ID }),
    });

    // inserted item must be bound to the OWNED layout, never the foreign wire id
    const inserted = createLayoutItemHandler.main.mock.calls[0][0];
    expect(inserted.layoutId).toBe(SERVER_LAYOUT_ID);
    expect(inserted.layoutId).not.toBe(FOREIGN_LAYOUT_ID);

    // the foreign id must NEVER appear in any delete call either
    for (const call of deleteLayoutItemByIdService.main.mock.calls) {
      expect(call[0]).not.toBe(FOREIGN_LAYOUT_ID);
    }
  });

  it('UPSERT: creates a layout for the principal when none exists, then binds items to the new id', async () => {
    findLayoutService.main.mockResolvedValue(null);
    createLayoutService.main.mockResolvedValue(undefined);
    getLayoutItemsService.main.mockResolvedValue([]);
    createLayoutItemHandler.main.mockResolvedValue(undefined);

    const result = await handler.main(ACCOUNT_ID, {
      id: FOREIGN_LAYOUT_ID,
      name: 'My dashboard',
      items: [validItem()],
    });

    // a layout is created, owned by the principal, with a server-generated id (never the wire id)
    const created = createLayoutService.main.mock.calls[0][0];
    expect(created.accountId).toBe(ACCOUNT_ID);
    expect(created.roleId ?? null).toBeNull();
    expect(created.id).not.toBe(FOREIGN_LAYOUT_ID);

    const inserted = createLayoutItemHandler.main.mock.calls[0][0];
    expect(inserted.layoutId).toBe(created.id);
    expect(result).toBe(true);
  });

  it('deletes existing items then inserts incoming ones through the create handler, returns true', async () => {
    findLayoutService.main.mockResolvedValue({
      id: SERVER_LAYOUT_ID,
      accountId: ACCOUNT_ID,
      roleId: null,
    });
    getLayoutItemsService.main.mockResolvedValue([{ id: 'old-item-id' }]);
    deleteLayoutItemByIdService.main.mockResolvedValue(undefined);
    createLayoutItemHandler.main.mockResolvedValue(undefined);

    const result = await handler.main(ACCOUNT_ID, {
      id: SERVER_LAYOUT_ID,
      name: 'My dashboard',
      items: [validItem({ widgetId: 'hub.launcher' })],
    });

    expect(deleteLayoutItemByIdService.main).toHaveBeenCalledWith(
      'old-item-id',
      undefined,
      undefined,
    );
    expect(createLayoutItemHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({ layoutId: SERVER_LAYOUT_ID, widgetId: 'hub.launcher' }),
      undefined,
    );
    expect(result).toBe(true);
  });

  it('returns true with an empty items list (clears all widgets)', async () => {
    findLayoutService.main.mockResolvedValue({
      id: SERVER_LAYOUT_ID,
      accountId: ACCOUNT_ID,
      roleId: null,
    });
    getLayoutItemsService.main.mockResolvedValue([]);

    const result = await handler.main(ACCOUNT_ID, { id: SERVER_LAYOUT_ID, name: null, items: [] });

    expect(createLayoutItemHandler.main).not.toHaveBeenCalled();
    expect(result).toBe(true);
  });

  it('throws BadRequestException when accountId is empty (neither-set path through guard)', async () => {
    await expect(handler.main('', { id: SERVER_LAYOUT_ID, name: null, items: [] })).rejects.toThrow(
      BadRequestException,
    );
  });

  it('DoS: rejects when the items array exceeds the cap', async () => {
    const tooMany = Array.from({ length: 257 }, (_, i) => validItem({ id: `item-${i}` }));

    await expect(
      handler.main(ACCOUNT_ID, { id: SERVER_LAYOUT_ID, name: null, items: tooMany }),
    ).rejects.toThrow(BadRequestException);
    expect(findLayoutService.main).not.toHaveBeenCalled();
  });

  it('rejects an item whose smallint geometry is out of range', async () => {
    findLayoutService.main.mockResolvedValue({
      id: SERVER_LAYOUT_ID,
      accountId: ACCOUNT_ID,
      roleId: null,
    });
    getLayoutItemsService.main.mockResolvedValue([]);

    await expect(
      handler.main(ACCOUNT_ID, {
        id: SERVER_LAYOUT_ID,
        name: null,
        items: [validItem({ cols: 40000 })],
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('forwards config as-is to the create handler when the item declares one', async () => {
    findLayoutService.main.mockResolvedValue({
      id: SERVER_LAYOUT_ID,
      accountId: ACCOUNT_ID,
      roleId: null,
    });
    getLayoutItemsService.main.mockResolvedValue([]);
    createLayoutItemHandler.main.mockResolvedValue(undefined);

    const config = { version: 1, reportId: 'report-1', filters: {}, mapping: { columns: ['a'] } };

    await handler.main(ACCOUNT_ID, {
      id: SERVER_LAYOUT_ID,
      name: 'My dashboard',
      items: [validItem({ config })],
    });

    const inserted = createLayoutItemHandler.main.mock.calls[0][0];
    expect(inserted.config).toBe(config);
  });

  it('forwards config: null to the create handler when the item carries no configuration', async () => {
    findLayoutService.main.mockResolvedValue({
      id: SERVER_LAYOUT_ID,
      accountId: ACCOUNT_ID,
      roleId: null,
    });
    getLayoutItemsService.main.mockResolvedValue([]);
    createLayoutItemHandler.main.mockResolvedValue(undefined);

    await handler.main(ACCOUNT_ID, {
      id: SERVER_LAYOUT_ID,
      name: 'My dashboard',
      items: [validItem()],
    });

    const inserted = createLayoutItemHandler.main.mock.calls[0][0];
    expect(inserted.config).toBeNull();
  });

  it('rejects an item whose widgetId exceeds 128 chars', async () => {
    findLayoutService.main.mockResolvedValue({
      id: SERVER_LAYOUT_ID,
      accountId: ACCOUNT_ID,
      roleId: null,
    });
    getLayoutItemsService.main.mockResolvedValue([]);

    await expect(
      handler.main(ACCOUNT_ID, {
        id: SERVER_LAYOUT_ID,
        name: null,
        items: [validItem({ widgetId: 'x'.repeat(129) })],
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
