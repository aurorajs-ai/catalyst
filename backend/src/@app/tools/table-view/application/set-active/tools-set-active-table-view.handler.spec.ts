import { ToolsFindTableViewByIdService } from '@app/tools/table-view/application/find/tools-find-table-view-by-id.service.js';
import { type ToolsTableViewAccount } from '@app/tools/table-view/domain/index.js';
import { uuid } from '@aurorajs.dev/core-back';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ToolsSetActiveTableViewHandler } from './tools-set-active-table-view.handler.js';
import { ToolsSetActiveTableViewService } from './tools-set-active-table-view.service.js';

const ACCOUNT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const VIEW_ID = '9d9d9d9d-9d9d-4d9d-8d9d-9d9d9d9d9d9d';

const account = (permissions: string[] = ['iam.tag.get']): ToolsTableViewAccount => ({
  id: ACCOUNT_ID,
  dPermissions: { all: permissions },
  tenants: [{ id: '11111111-1111-4111-8111-111111111111' }],
  dAncestorTenants: [],
});

describe('ToolsSetActiveTableViewHandler', () => {
  let handler: ToolsSetActiveTableViewHandler;
  const setActiveService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const handlerMeta = { timezone: 'UTC' };

  beforeEach(async () => {
    vi.clearAllMocks();
    setActiveService.main.mockResolvedValue(undefined);
    findByIdService.main.mockResolvedValue(null);

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsSetActiveTableViewHandler,
        { provide: ToolsSetActiveTableViewService, useValue: setActiveService },
        { provide: ToolsFindTableViewByIdService, useValue: findByIdService },
      ],
    }).compile();

    handler = moduleRef.get(ToolsSetActiveTableViewHandler);
  });

  it('upserts the default view of the token account once, personal and untenanted, with the pointer', async () => {
    await handler.main({ tableId: 'iam.tag.list', viewId: VIEW_ID }, account(), handlerMeta);

    expect(setActiveService.main).toHaveBeenCalledOnce();
    expect(setActiveService.main.mock.calls[0][0]).toStrictEqual({
      id: uuid(`tools.tableView.default:${ACCOUNT_ID}:iam.tag.list`),
      tableId: 'iam.tag.list',
      name: 'default',
      ownerAccountId: ACCOUNT_ID,
      isShared: false,
      tenantId: null,
      isDefault: true,
      state: {},
      activeViewId: VIEW_ID,
    });
  });

  it.each([
    ['null', null],
    ['absent', undefined],
  ])('stores a null pointer when viewId is %s', async (_label, viewId) => {
    await handler.main({ tableId: 'iam.tag.list', viewId }, account(), handlerMeta);

    expect(setActiveService.main.mock.calls[0][0].activeViewId).toBeNull();
  });

  it('limits the conflict update to the pointer and the update stamp, so existing columns survive', async () => {
    await handler.main({ tableId: 'iam.tag.list', viewId: VIEW_ID }, account(), handlerMeta);

    const meta = setActiveService.main.mock.calls[0][1];
    expect(meta.timezone).toBe('UTC');
    expect(meta.repositoryOptions.conflictUpdateFields).toStrictEqual([
      'activeViewId',
      'updatedAt',
    ]);
  });

  it('returns the row read back after the upsert', async () => {
    const readBack = { id: 'stored' };
    findByIdService.main.mockResolvedValueOnce(readBack);

    await expect(
      handler.main({ tableId: 'iam.tag.list', viewId: VIEW_ID }, account(), handlerMeta),
    ).resolves.toBe(readBack);
    expect(findByIdService.main).toHaveBeenCalledWith(
      uuid(`tools.tableView.default:${ACCOUNT_ID}:iam.tag.list`),
      undefined,
      handlerMeta,
    );
  });

  it('refuses with a 403 without the read permission of the list, iam.sudo included, and writes nothing', async () => {
    await expect(
      handler.main(
        { tableId: 'iam.tag.list', viewId: VIEW_ID },
        account(['iam.sudo']),
        handlerMeta,
      ),
    ).rejects.toThrow(ForbiddenException);

    expect(setActiveService.main).not.toHaveBeenCalled();
  });

  it('rejects a malformed tableId with a 400 and writes nothing', async () => {
    await expect(
      handler.main({ tableId: 'iam.tag', viewId: VIEW_ID }, account(), handlerMeta),
    ).rejects.toThrow(BadRequestException);

    expect(setActiveService.main).not.toHaveBeenCalled();
  });
});
