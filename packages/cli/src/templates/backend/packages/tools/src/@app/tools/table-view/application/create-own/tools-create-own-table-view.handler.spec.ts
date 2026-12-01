import { ToolsFindTableViewByIdService } from '@app/tools/table-view/application/find/tools-find-table-view-by-id.service.js';
import {
  TOOLS_TABLE_VIEW_SHARE_PERMISSION,
  type ToolsTableViewAccount,
} from '@app/tools/table-view/domain/index.js';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ToolsCreateOwnTableViewHandler } from './tools-create-own-table-view.handler.js';
import { ToolsCreateOwnTableViewService } from './tools-create-own-table-view.service.js';

const ACCOUNT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const OTHER_ACCOUNT_ID = '9d9d9d9d-9d9d-4d9d-8d9d-9d9d9d9d9d9d';
const T1 = '11111111-1111-4111-8111-111111111111';
const T2 = '22222222-2222-4222-8222-222222222222';
const PARENT = '33333333-3333-4333-8333-333333333333';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const account = (overrides: Partial<ToolsTableViewAccount> = {}): ToolsTableViewAccount => ({
  id: ACCOUNT_ID,
  dPermissions: { all: ['iam.tag.get', TOOLS_TABLE_VIEW_SHARE_PERMISSION] },
  tenants: [{ id: T1 }, { id: T2 }],
  dAncestorTenants: [PARENT],
  ...overrides,
});

const payload = (overrides: Record<string, unknown> = {}) => ({
  tableId: 'iam.tag.list',
  name: 'Open items',
  state: { filter: 'eyJhIjoxfQ', sort: '-name' },
  ...overrides,
});

describe('ToolsCreateOwnTableViewHandler', () => {
  let handler: ToolsCreateOwnTableViewHandler;
  const createService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const handlerMeta = { timezone: 'UTC' };

  const stored = () => createService.main.mock.calls[0][0];

  beforeEach(async () => {
    vi.clearAllMocks();
    createService.main.mockResolvedValue(undefined);
    findByIdService.main.mockImplementation(async (id: string) => ({ id }));

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsCreateOwnTableViewHandler,
        { provide: ToolsCreateOwnTableViewService, useValue: createService },
        { provide: ToolsFindTableViewByIdService, useValue: findByIdService },
      ],
    }).compile();

    handler = moduleRef.get(ToolsCreateOwnTableViewHandler);
  });

  it('stores a personal view of the token account without tenant and returns it', async () => {
    const result = await handler.main(payload(), account(), handlerMeta);

    expect(stored()).toEqual({
      id: expect.stringMatching(UUID),
      tableId: 'iam.tag.list',
      name: 'Open items',
      ownerAccountId: ACCOUNT_ID,
      isShared: false,
      tenantId: null,
      isDefault: false,
      state: { filter: 'eyJhIjoxfQ', sort: '-name' },
    });
    expect(createService.main).toHaveBeenCalledWith(stored(), handlerMeta);
    expect(result).toEqual({ id: stored().id });
  });

  it('takes the owner from the token whatever the payload says and never writes isDefault', async () => {
    await handler.main(
      payload({ ownerAccountId: OTHER_ACCOUNT_ID, isDefault: true, id: 'forced-id' }),
      account(),
      handlerMeta,
    );

    expect(stored().ownerAccountId).toBe(ACCOUNT_ID);
    expect(stored().isDefault).toBe(false);
    expect(stored().id).toMatch(UUID);
  });

  it('drops the tenant of a view that is not shared', async () => {
    await handler.main(payload({ isShared: false, tenantId: T1 }), account(), handlerMeta);

    expect(stored().isShared).toBe(false);
    expect(stored().tenantId).toBeNull();
  });

  it('shares in the direct tenant the owner chose among several', async () => {
    await handler.main(payload({ isShared: true, tenantId: T2 }), account(), handlerMeta);

    expect(stored()).toMatchObject({ isShared: true, tenantId: T2, ownerAccountId: ACCOUNT_ID });
  });

  it('refuses to share without tools.tableView.share and writes nothing', async () => {
    await expect(
      handler.main(
        payload({ isShared: true, tenantId: T1 }),
        account({ dPermissions: { all: ['iam.tag.get'] } }),
        handlerMeta,
      ),
    ).rejects.toThrow(ForbiddenException);

    expect(createService.main).not.toHaveBeenCalled();
  });

  it('still creates a personal view without the share permission', async () => {
    await handler.main(payload(), account({ dPermissions: { all: ['iam.tag.get'] } }), handlerMeta);

    expect(createService.main).toHaveBeenCalledOnce();
  });

  it('rejects a shared view without tenant with a 400', async () => {
    await expect(handler.main(payload({ isShared: true }), account(), handlerMeta)).rejects.toThrow(
      BadRequestException,
    );

    expect(createService.main).not.toHaveBeenCalled();
  });

  it.each([
    ['an ancestor of a direct tenant', PARENT],
    ['a tenant the owner does not belong to', '44444444-4444-4444-8444-444444444444'],
  ])('rejects sharing in %s with a 400', async (_label, tenantId) => {
    await expect(
      handler.main(payload({ isShared: true, tenantId }), account(), handlerMeta),
    ).rejects.toThrow(BadRequestException);

    expect(createService.main).not.toHaveBeenCalled();
  });

  it('rejects a descendant that only dTenants carries', async () => {
    const principal = { ...account(), dTenants: [T1, T2, 'child'] } as ToolsTableViewAccount;

    await expect(
      handler.main(payload({ isShared: true, tenantId: 'child' }), principal, handlerMeta),
    ).rejects.toThrow(BadRequestException);
  });

  it.each([
    ['a state carrying the page', { state: { page: 2 } }],
    ['a state carrying the search', { state: { search: 'x' } }],
    ['a malformed tableId', { tableId: 'iam.tag' }],
    ['a blank name', { name: ' ' }],
  ])('rejects %s with a 400 and writes nothing', async (_label, overrides) => {
    await expect(handler.main(payload(overrides), account(), handlerMeta)).rejects.toThrow(
      BadRequestException,
    );

    expect(createService.main).not.toHaveBeenCalled();
  });

  it('refuses with a 403 without the read permission derived from the tableId', async () => {
    await expect(
      handler.main(payload(), account({ dPermissions: { all: ['iam.sudo'] } }), handlerMeta),
    ).rejects.toThrow(ForbiddenException);

    expect(createService.main).not.toHaveBeenCalled();
  });
});
