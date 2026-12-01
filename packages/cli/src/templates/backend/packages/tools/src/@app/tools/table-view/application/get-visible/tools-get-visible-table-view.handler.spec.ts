import { ToolsGetTableViewsService } from '@app/tools/table-view/application/get/tools-get-table-views.service.js';
import { type ToolsTableViewAccount } from '@app/tools/table-view/domain/index.js';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ToolsGetVisibleTableViewHandler } from './tools-get-visible-table-view.handler.js';

const ACCOUNT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const TENANT_DIRECT = '11111111-1111-4111-8111-111111111111';
const TENANT_PARENT = '22222222-2222-4222-8222-222222222222';
const TENANT_CHILD_ONLY_IN_DTENANTS = '33333333-3333-4333-8333-333333333333';

const account = (overrides: Partial<ToolsTableViewAccount> = {}): ToolsTableViewAccount => ({
  id: ACCOUNT_ID,
  dPermissions: { all: ['iam.tag.get'] },
  tenants: [{ id: TENANT_DIRECT }],
  dAncestorTenants: [TENANT_PARENT],
  ...overrides,
});

describe('ToolsGetVisibleTableViewHandler', () => {
  let handler: ToolsGetVisibleTableViewHandler;
  const getService = { main: vi.fn() };
  const handlerMeta = { timezone: 'UTC' };

  beforeEach(async () => {
    vi.clearAllMocks();
    getService.main.mockResolvedValue([]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsGetVisibleTableViewHandler,
        { provide: ToolsGetTableViewsService, useValue: getService },
      ],
    }).compile();

    handler = moduleRef.get(ToolsGetVisibleTableViewHandler);
  });

  it('queries the tableId, the own personal views and the shared views of direct tenants and ancestors', async () => {
    await handler.main('iam.tag.list', account(), handlerMeta);

    expect(getService.main).toHaveBeenCalledWith(
      {
        where: {
          and: [
            { tableId: { eq: 'iam.tag.list' } },
            {
              or: [
                {
                  and: [{ isShared: { eq: false } }, { ownerAccountId: { eq: ACCOUNT_ID } }],
                },
                {
                  and: [
                    { isShared: { eq: true } },
                    { tenantId: { in: [TENANT_DIRECT, TENANT_PARENT] } },
                  ],
                },
              ],
            },
          ],
        },
        order: [
          { field: 'isDefault', dir: 'desc' },
          { field: 'name', dir: 'asc' },
        ],
      },
      undefined,
      handlerMeta,
    );
  });

  it('never widens the shared branch with the descendants that dTenants may add', async () => {
    const principal = {
      ...account(),
      dTenants: [TENANT_DIRECT, TENANT_CHILD_ONLY_IN_DTENANTS],
    } as ToolsTableViewAccount;

    await handler.main('iam.tag.list', principal, handlerMeta);

    const statement = JSON.stringify(getService.main.mock.calls[0][0]);

    expect(statement).not.toContain(TENANT_CHILD_ONLY_IN_DTENANTS);
  });

  it('lists a tenant that is both direct and ancestor once', async () => {
    await handler.main(
      'iam.tag.list',
      account({ dAncestorTenants: [TENANT_DIRECT, TENANT_PARENT] }),
      handlerMeta,
    );

    expect(JSON.stringify(getService.main.mock.calls[0][0])).toContain(
      `"in":["${TENANT_DIRECT}","${TENANT_PARENT}"]`,
    );
  });

  it('adds no shared branch when the account has no tenant at all', async () => {
    await handler.main('iam.tag.list', account({ tenants: [], dAncestorTenants: [] }), handlerMeta);

    const statement = getService.main.mock.calls[0][0];

    expect(statement.where.and[1].or).toEqual([
      { and: [{ isShared: { eq: false } }, { ownerAccountId: { eq: ACCOUNT_ID } }] },
    ]);
  });

  it('returns what the read service returns', async () => {
    const rows = [{ id: 'view-1' }];
    getService.main.mockResolvedValue(rows);

    await expect(handler.main('iam.tag.list', account(), handlerMeta)).resolves.toBe(rows);
  });

  it('refuses with a 403 without the read permission derived from the tableId and reads nothing', async () => {
    await expect(
      handler.main(
        'iam.tag.list',
        account({ dPermissions: { all: ['iam.role.get'] } }),
        handlerMeta,
      ),
    ).rejects.toThrow(ForbiddenException);

    expect(getService.main).not.toHaveBeenCalled();
  });

  it('refuses iam.sudo without the derived permission', async () => {
    await expect(
      handler.main('iam.tag.list', account({ dPermissions: { all: ['iam.sudo'] } }), handlerMeta),
    ).rejects.toThrow(ForbiddenException);
  });

  it('refuses a malformed tableId with a 400 and reads nothing', async () => {
    await expect(handler.main('iam.tag', account(), handlerMeta)).rejects.toThrow(
      BadRequestException,
    );

    expect(getService.main).not.toHaveBeenCalled();
  });
});
