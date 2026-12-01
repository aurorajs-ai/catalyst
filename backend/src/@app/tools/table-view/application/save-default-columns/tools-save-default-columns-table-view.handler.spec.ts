import { ToolsFindTableViewByIdService } from '@app/tools/table-view/application/find/tools-find-table-view-by-id.service.js';
import { type ToolsTableViewAccount } from '@app/tools/table-view/domain/index.js';
import { uuid } from '@aurorajs.dev/core-back';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ToolsSaveDefaultColumnsTableViewHandler } from './tools-save-default-columns-table-view.handler.js';
import { ToolsSaveDefaultColumnsTableViewService } from './tools-save-default-columns-table-view.service.js';

const ACCOUNT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const OTHER_ID = '9d9d9d9d-9d9d-4d9d-8d9d-9d9d9d9d9d9d';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const COLUMNS = {
  columnPinning: { left: ['name'], right: [] },
  columnVisibility: { name: true, createdAt: false },
  columnOrder: ['name', 'createdAt'],
};

const account = (
  id = ACCOUNT_ID,
  permissions: string[] = ['iam.tag.get'],
): ToolsTableViewAccount => ({
  id,
  dPermissions: { all: permissions },
  tenants: [{ id: '11111111-1111-4111-8111-111111111111' }],
  dAncestorTenants: [],
});

describe('ToolsSaveDefaultColumnsTableViewHandler', () => {
  let handler: ToolsSaveDefaultColumnsTableViewHandler;
  const saveService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const handlerMeta = { timezone: 'UTC' };

  const saved = (call = 0) => saveService.main.mock.calls[call][0];

  beforeEach(async () => {
    vi.clearAllMocks();
    saveService.main.mockResolvedValue(undefined);
    findByIdService.main.mockResolvedValue(null);

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsSaveDefaultColumnsTableViewHandler,
        { provide: ToolsSaveDefaultColumnsTableViewService, useValue: saveService },
        { provide: ToolsFindTableViewByIdService, useValue: findByIdService },
      ],
    }).compile();

    handler = moduleRef.get(ToolsSaveDefaultColumnsTableViewHandler);
  });

  it('stores one personal, untenanted default view of the token account in a single upsert', async () => {
    await handler.main({ tableId: 'iam.tag.list', columns: COLUMNS }, account(), handlerMeta);

    expect(saveService.main).toHaveBeenCalledOnce();
    expect(saved()).toStrictEqual({
      id: uuid(`tools.tableView.default:${ACCOUNT_ID}:iam.tag.list`),
      tableId: 'iam.tag.list',
      name: 'default',
      ownerAccountId: ACCOUNT_ID,
      isShared: false,
      tenantId: null,
      isDefault: true,
      state: { columns: COLUMNS },
    });
    expect(saved().id).toMatch(UUID);
    expect(saveService.main.mock.calls[0][1]).toBe(handlerMeta);
  });

  it('never carries activeViewId, so a column save leaves the active view pointer untouched', async () => {
    await handler.main({ tableId: 'iam.tag.list', columns: COLUMNS }, account(), handlerMeta);

    expect(Object.keys(saved())).not.toContain('activeViewId');
  });

  it('derives the same id for the same account and tableId, so concurrent saves meet on one row', async () => {
    await handler.main({ tableId: 'iam.tag.list', columns: COLUMNS }, account(), handlerMeta);
    await handler.main({ tableId: 'iam.tag.list', columns: {} }, account(), handlerMeta);

    expect(saved(1).id).toBe(saved(0).id);
  });

  it.each([
    ['another account', 'iam.tag.list', OTHER_ID],
    ['another tableId', 'iam.tag.other', ACCOUNT_ID],
  ])('derives another id for %s', async (_label, tableId, accountId) => {
    await handler.main({ tableId: 'iam.tag.list', columns: COLUMNS }, account(), handlerMeta);
    await handler.main({ tableId, columns: COLUMNS }, account(accountId), handlerMeta);

    expect(saved(1).id).not.toBe(saved(0).id);
  });

  it('keeps the filter and sort of the existing default view and replaces only the columns', async () => {
    findByIdService.main.mockResolvedValueOnce({
      state: { filter: 'eyJhIjoxfQ', sort: '-name', columns: { columnOrder: ['old'] } },
    });

    await handler.main({ tableId: 'iam.tag.list', columns: COLUMNS }, account(), handlerMeta);

    expect(saved().state).toStrictEqual({
      filter: 'eyJhIjoxfQ',
      sort: '-name',
      columns: COLUMNS,
    });
    expect(findByIdService.main).toHaveBeenNthCalledWith(
      1,
      uuid(`tools.tableView.default:${ACCOUNT_ID}:iam.tag.list`),
      undefined,
      handlerMeta,
    );
  });

  it('returns the view read back after the save', async () => {
    const readBack = { id: 'stored' };
    findByIdService.main.mockResolvedValueOnce(null).mockResolvedValueOnce(readBack);

    await expect(
      handler.main({ tableId: 'iam.tag.list', columns: COLUMNS }, account(), handlerMeta),
    ).resolves.toBe(readBack);
  });

  it('refuses with a 403 without the read permission derived from the tableId and writes nothing', async () => {
    await expect(
      handler.main(
        { tableId: 'iam.tag.list', columns: COLUMNS },
        account(ACCOUNT_ID, ['iam.sudo']),
        handlerMeta,
      ),
    ).rejects.toThrow(ForbiddenException);

    expect(saveService.main).not.toHaveBeenCalled();
  });

  it.each([
    ['a malformed tableId', { tableId: 'iam.tag', columns: COLUMNS }],
    ['columns with an unknown key', { tableId: 'iam.tag.list', columns: { columnSizing: {} } }],
    ['columns that are not an object', { tableId: 'iam.tag.list', columns: 'name' }],
  ])('rejects %s with a 400 and writes nothing', async (_label, payload) => {
    await expect(handler.main(payload, account(), handlerMeta)).rejects.toThrow(
      BadRequestException,
    );

    expect(saveService.main).not.toHaveBeenCalled();
  });
});
