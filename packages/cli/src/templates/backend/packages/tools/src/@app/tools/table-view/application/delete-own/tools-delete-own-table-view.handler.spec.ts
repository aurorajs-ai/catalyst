import { ToolsFindTableViewByIdService } from '@app/tools/table-view/application/find/tools-find-table-view-by-id.service.js';
import {
  TOOLS_TABLE_VIEW_SUDO_PERMISSION,
  type ToolsTableViewAccount,
} from '@app/tools/table-view/domain/index.js';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ToolsDeleteOwnTableViewHandler } from './tools-delete-own-table-view.handler.js';
import { ToolsDeleteOwnTableViewService } from './tools-delete-own-table-view.service.js';

const ACCOUNT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const OTHER_ID = '9d9d9d9d-9d9d-4d9d-8d9d-9d9d9d9d9d9d';
const VIEW_ID = '0b9a5f4e-2f3c-4a3f-8d4e-9a1f1c2d3e4f';
const OWNER_CONSTRAINT = { where: { ownerAccountId: { eq: ACCOUNT_ID } } };
const SUDO_CONSTRAINT = {
  where: { or: [{ ownerAccountId: { eq: ACCOUNT_ID } }, { isShared: { eq: true } }] },
};

const account = (permissions: string[] = ['iam.tag.get']): ToolsTableViewAccount => ({
  id: ACCOUNT_ID,
  dPermissions: { all: permissions },
  tenants: [],
  dAncestorTenants: [],
});

const row = (overrides: Record<string, unknown> = {}) => ({
  id: VIEW_ID,
  tableId: 'iam.tag.list',
  ownerAccountId: ACCOUNT_ID,
  isShared: false,
  ...overrides,
});

type EqWhere = Record<string, { eq: unknown }>;

/**
 * Applies the lookup constraint to the stored view, as the database would: a missing constraint
 * returns the row, so a handler that drops or widens its ownership scope fails these tests.
 */
const filteredByConstraint = (view: Record<string, unknown>) =>
  vi.fn(async (_id: string, constraint?: { where?: EqWhere | { or: EqWhere[] } }) => {
    const where = constraint?.where;
    if (!where) return view;
    const branches = 'or' in where ? (where.or as EqWhere[]) : [where as EqWhere];
    const matches = branches.some((branch) =>
      Object.entries(branch).every(([field, { eq }]) => view[field] === eq),
    );
    return matches ? view : null;
  });

describe('ToolsDeleteOwnTableViewHandler', () => {
  let handler: ToolsDeleteOwnTableViewHandler;
  const deleteService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const handlerMeta = { timezone: 'UTC' };

  beforeEach(async () => {
    vi.clearAllMocks();
    deleteService.main.mockResolvedValue(undefined);
    findByIdService.main.mockResolvedValue(row());

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsDeleteOwnTableViewHandler,
        { provide: ToolsDeleteOwnTableViewService, useValue: deleteService },
        { provide: ToolsFindTableViewByIdService, useValue: findByIdService },
      ],
    }).compile();

    handler = moduleRef.get(ToolsDeleteOwnTableViewHandler);
  });

  it('deletes an own view, scoped to the owner', async () => {
    const result = await handler.main(VIEW_ID, account(), handlerMeta);

    expect(result).toBe(true);
    expect(findByIdService.main).toHaveBeenCalledWith(VIEW_ID, OWNER_CONSTRAINT, handlerMeta);
    expect(deleteService.main).toHaveBeenCalledWith(VIEW_ID, OWNER_CONSTRAINT, handlerMeta);
  });

  it('answers not found for a view outside its reach and deletes nothing', async () => {
    findByIdService.main.mockImplementation(
      filteredByConstraint(row({ ownerAccountId: OTHER_ID })),
    );

    await expect(handler.main(VIEW_ID, account(), handlerMeta)).rejects.toThrow(NotFoundException);

    expect(deleteService.main).not.toHaveBeenCalled();
  });

  it('deletes a shared view of another account as iam.sudo, with the sudo constraint', async () => {
    findByIdService.main.mockResolvedValueOnce(row({ ownerAccountId: OTHER_ID, isShared: true }));

    await handler.main(
      VIEW_ID,
      account([TOOLS_TABLE_VIEW_SUDO_PERMISSION, 'iam.tag.get']),
      handlerMeta,
    );

    expect(findByIdService.main).toHaveBeenCalledWith(VIEW_ID, SUDO_CONSTRAINT, handlerMeta);
    expect(deleteService.main).toHaveBeenCalledWith(VIEW_ID, SUDO_CONSTRAINT, handlerMeta);
  });

  it('deletes a shared view that has no owner as iam.sudo', async () => {
    findByIdService.main.mockResolvedValueOnce(row({ ownerAccountId: null, isShared: true }));

    await handler.main(
      VIEW_ID,
      account([TOOLS_TABLE_VIEW_SUDO_PERMISSION, 'iam.tag.get']),
      handlerMeta,
    );

    expect(deleteService.main).toHaveBeenCalledOnce();
  });

  it('answers not found for a personal view of another account even as iam.sudo', async () => {
    findByIdService.main.mockImplementation(
      filteredByConstraint(row({ ownerAccountId: OTHER_ID })),
    );

    await expect(
      handler.main(
        VIEW_ID,
        account([TOOLS_TABLE_VIEW_SUDO_PERMISSION, 'iam.tag.get']),
        handlerMeta,
      ),
    ).rejects.toThrow(NotFoundException);

    expect(deleteService.main).not.toHaveBeenCalled();
  });

  it('checks the read permission against the stored tableId, sudo included', async () => {
    findByIdService.main.mockResolvedValueOnce(row({ tableId: 'iam.role.list' }));

    await expect(
      handler.main(VIEW_ID, account([TOOLS_TABLE_VIEW_SUDO_PERMISSION]), handlerMeta),
    ).rejects.toThrow(ForbiddenException);

    expect(deleteService.main).not.toHaveBeenCalled();
  });
});
