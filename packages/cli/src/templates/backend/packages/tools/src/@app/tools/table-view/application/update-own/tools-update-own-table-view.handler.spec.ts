import { ToolsFindTableViewByIdService } from '@app/tools/table-view/application/find/tools-find-table-view-by-id.service.js';
import {
  TOOLS_TABLE_VIEW_SHARE_PERMISSION,
  TOOLS_TABLE_VIEW_SUDO_PERMISSION,
  type ToolsTableViewAccount,
} from '@app/tools/table-view/domain/index.js';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ToolsUpdateOwnTableViewHandler } from './tools-update-own-table-view.handler.js';
import { ToolsUpdateOwnTableViewService } from './tools-update-own-table-view.service.js';

const ACCOUNT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const OTHER_ID = '9d9d9d9d-9d9d-4d9d-8d9d-9d9d9d9d9d9d';
const VIEW_ID = '0b9a5f4e-2f3c-4a3f-8d4e-9a1f1c2d3e4f';
const T1 = '11111111-1111-4111-8111-111111111111';
const T2 = '22222222-2222-4222-8222-222222222222';
const PARENT = '33333333-3333-4333-8333-333333333333';
const OWNER_CONSTRAINT = { where: { ownerAccountId: { eq: ACCOUNT_ID } } };
const SUDO_CONSTRAINT = {
  where: { or: [{ ownerAccountId: { eq: ACCOUNT_ID } }, { isShared: { eq: true } }] },
};

const account = (
  permissions: string[] = ['iam.tag.get'],
  overrides: Partial<ToolsTableViewAccount> = {},
): ToolsTableViewAccount => ({
  id: ACCOUNT_ID,
  dPermissions: { all: permissions },
  tenants: [{ id: T1 }, { id: T2 }],
  dAncestorTenants: [PARENT],
  ...overrides,
});

const row = (overrides: Record<string, unknown> = {}) => ({
  id: VIEW_ID,
  tableId: 'iam.tag.list',
  name: 'Open items',
  ownerAccountId: ACCOUNT_ID,
  isShared: false,
  tenantId: null,
  isDefault: false,
  state: { filter: 'a', sort: 'x' },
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

describe('ToolsUpdateOwnTableViewHandler', () => {
  let handler: ToolsUpdateOwnTableViewHandler;
  const updateService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const handlerMeta = { timezone: 'UTC' };

  const writtenDelta = () => updateService.main.mock.calls[0][0];

  beforeEach(async () => {
    vi.clearAllMocks();
    updateService.main.mockResolvedValue(undefined);
    findByIdService.main.mockResolvedValue(row());

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsUpdateOwnTableViewHandler,
        { provide: ToolsUpdateOwnTableViewService, useValue: updateService },
        { provide: ToolsFindTableViewByIdService, useValue: findByIdService },
      ],
    }).compile();

    handler = moduleRef.get(ToolsUpdateOwnTableViewHandler);
  });

  describe('as the owner', () => {
    it('renames the view writing only the changed column, scoped to the owner', async () => {
      await handler.main({ id: VIEW_ID, name: 'Renamed' }, account(), handlerMeta);

      expect(findByIdService.main).toHaveBeenNthCalledWith(
        1,
        VIEW_ID,
        OWNER_CONSTRAINT,
        handlerMeta,
      );
      expect(updateService.main).toHaveBeenCalledWith(
        { id: VIEW_ID, name: 'Renamed' },
        OWNER_CONSTRAINT,
        handlerMeta,
      );
    });

    it('returns the view read back after the write', async () => {
      const updated = row({ name: 'Renamed' });
      findByIdService.main.mockResolvedValueOnce(row()).mockResolvedValueOnce(updated);

      await expect(
        handler.main({ id: VIEW_ID, name: 'Renamed' }, account(), handlerMeta),
      ).resolves.toBe(updated);
    });

    it('replaces the state whole instead of merging it', async () => {
      await handler.main({ id: VIEW_ID, state: { filter: 'b' } }, account(), handlerMeta);

      expect(writtenDelta()).toEqual({ id: VIEW_ID, state: { filter: 'b' } });
    });

    it('writes nothing when the payload changes nothing', async () => {
      await handler.main({ id: VIEW_ID, name: 'Open items' }, account(), handlerMeta);

      expect(updateService.main).not.toHaveBeenCalled();
    });

    it('answers not found for a view outside its reach and writes nothing', async () => {
      findByIdService.main.mockImplementation(
        filteredByConstraint(row({ ownerAccountId: OTHER_ID })),
      );

      await expect(
        handler.main({ id: VIEW_ID, name: 'Renamed' }, account(), handlerMeta),
      ).rejects.toThrow(NotFoundException);

      expect(updateService.main).not.toHaveBeenCalled();
    });

    it('shares a personal view in one of its direct tenants', async () => {
      await handler.main(
        { id: VIEW_ID, isShared: true, tenantId: T2 },
        account(['iam.tag.get', TOOLS_TABLE_VIEW_SHARE_PERMISSION]),
        handlerMeta,
      );

      expect(writtenDelta()).toEqual({ id: VIEW_ID, isShared: true, tenantId: T2 });
    });

    it('refuses to share without the share permission and writes nothing', async () => {
      await expect(
        handler.main({ id: VIEW_ID, isShared: true, tenantId: T1 }, account(), handlerMeta),
      ).rejects.toThrow(ForbiddenException);

      expect(updateService.main).not.toHaveBeenCalled();
    });

    it.each([
      ['no tenant', undefined],
      ['an ancestor', PARENT],
      ['a foreign tenant', '44444444-4444-4444-8444-444444444444'],
    ])('rejects sharing with %s with a 400', async (_label, tenantId) => {
      await expect(
        handler.main(
          { id: VIEW_ID, isShared: true, tenantId },
          account(['iam.tag.get', TOOLS_TABLE_VIEW_SHARE_PERMISSION]),
          handlerMeta,
        ),
      ).rejects.toThrow(BadRequestException);

      expect(updateService.main).not.toHaveBeenCalled();
    });

    it('moves a shared view to another direct tenant', async () => {
      findByIdService.main.mockResolvedValueOnce(row({ isShared: true, tenantId: T1 }));

      await handler.main(
        { id: VIEW_ID, tenantId: T2 },
        account(['iam.tag.get', TOOLS_TABLE_VIEW_SHARE_PERMISSION]),
        handlerMeta,
      );

      expect(writtenDelta()).toEqual({ id: VIEW_ID, tenantId: T2 });
    });

    it('unsharing clears the tenant', async () => {
      findByIdService.main.mockResolvedValueOnce(row({ isShared: true, tenantId: T1 }));

      await handler.main({ id: VIEW_ID, isShared: false }, account(), handlerMeta);

      expect(writtenDelta()).toEqual({ id: VIEW_ID, isShared: false, tenantId: null });
    });

    it('unsharing clears the tenant even when the payload still names one', async () => {
      findByIdService.main.mockResolvedValueOnce(row({ isShared: true, tenantId: T1 }));

      await handler.main({ id: VIEW_ID, isShared: false, tenantId: T2 }, account(), handlerMeta);

      expect(writtenDelta()).toEqual({ id: VIEW_ID, isShared: false, tenantId: null });
    });

    it('renames an already shared view without asking for the share permission again', async () => {
      findByIdService.main.mockResolvedValueOnce(row({ isShared: true, tenantId: T1 }));

      await handler.main({ id: VIEW_ID, name: 'Renamed' }, account(), handlerMeta);

      expect(writtenDelta()).toEqual({ id: VIEW_ID, name: 'Renamed' });
    });

    it('never turns the default view into a shared one', async () => {
      findByIdService.main.mockResolvedValueOnce(row({ isDefault: true, name: 'default' }));

      await expect(
        handler.main(
          { id: VIEW_ID, isShared: true, tenantId: T1 },
          account(['iam.tag.get', TOOLS_TABLE_VIEW_SHARE_PERMISSION]),
          handlerMeta,
        ),
      ).rejects.toThrow(BadRequestException);

      expect(updateService.main).not.toHaveBeenCalled();
    });

    it('checks the read permission against the stored tableId', async () => {
      findByIdService.main.mockResolvedValueOnce(row({ tableId: 'iam.role.list' }));

      await expect(
        handler.main({ id: VIEW_ID, name: 'Renamed' }, account(['iam.tag.get']), handlerMeta),
      ).rejects.toThrow(ForbiddenException);

      expect(updateService.main).not.toHaveBeenCalled();
    });

    it('does not let iam.sudo skip the stored tableId permission', async () => {
      findByIdService.main.mockResolvedValueOnce(row({ tableId: 'iam.role.list' }));

      await expect(
        handler.main(
          { id: VIEW_ID, name: 'Renamed' },
          account([TOOLS_TABLE_VIEW_SUDO_PERMISSION]),
          handlerMeta,
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it.each([
      ['a state carrying the page', { state: { page: 3 } }],
      ['a blank name', { name: '' }],
    ])('rejects %s with a 400 and writes nothing', async (_label, changes) => {
      await expect(
        handler.main({ id: VIEW_ID, ...changes }, account(), handlerMeta),
      ).rejects.toThrow(BadRequestException);

      expect(updateService.main).not.toHaveBeenCalled();
    });

    it('ignores a tableId, owner or default flag in the payload', async () => {
      await handler.main(
        {
          id: VIEW_ID,
          name: 'Renamed',
          tableId: 'iam.role.list',
          ownerAccountId: OTHER_ID,
          isDefault: true,
        } as never,
        account(),
        handlerMeta,
      );

      expect(writtenDelta()).toEqual({ id: VIEW_ID, name: 'Renamed' });
    });
  });

  describe('as iam.sudo on a view of another account', () => {
    const sudo = () => account([TOOLS_TABLE_VIEW_SUDO_PERMISSION, 'iam.tag.get']);
    const foreignShared = (overrides: Record<string, unknown> = {}) =>
      row({ ownerAccountId: OTHER_ID, isShared: true, tenantId: T1, ...overrides });

    it('looks the view up with the sudo constraint', async () => {
      findByIdService.main.mockResolvedValueOnce(foreignShared());

      await handler.main({ id: VIEW_ID, name: 'Renamed' }, sudo(), handlerMeta);

      expect(findByIdService.main).toHaveBeenNthCalledWith(
        1,
        VIEW_ID,
        SUDO_CONSTRAINT,
        handlerMeta,
      );
      expect(updateService.main).toHaveBeenCalledWith(
        { id: VIEW_ID, name: 'Renamed' },
        SUDO_CONSTRAINT,
        handlerMeta,
      );
    });

    it('edits name and state of a shared view of another account', async () => {
      findByIdService.main.mockResolvedValueOnce(foreignShared());

      await handler.main(
        { id: VIEW_ID, name: 'Renamed', state: { sort: 'y' } },
        sudo(),
        handlerMeta,
      );

      expect(writtenDelta()).toEqual({ id: VIEW_ID, name: 'Renamed', state: { sort: 'y' } });
    });

    it('edits a shared view that has no owner', async () => {
      findByIdService.main.mockResolvedValueOnce(foreignShared({ ownerAccountId: null }));

      await handler.main({ id: VIEW_ID, name: 'Renamed' }, sudo(), handlerMeta);

      expect(writtenDelta()).toEqual({ id: VIEW_ID, name: 'Renamed' });
    });

    it('answers not found for a personal view of another account', async () => {
      findByIdService.main.mockImplementation(
        filteredByConstraint(row({ ownerAccountId: OTHER_ID })),
      );

      await expect(
        handler.main({ id: VIEW_ID, name: 'Renamed' }, sudo(), handlerMeta),
      ).rejects.toThrow(NotFoundException);

      expect(updateService.main).not.toHaveBeenCalled();
    });

    it.each([
      ['making it personal', { isShared: false }],
      ['moving it to another tenant', { tenantId: T2 }],
    ])('rejects %s with a 400 and leaves the view unchanged', async (_label, changes) => {
      findByIdService.main.mockResolvedValueOnce(foreignShared());

      await expect(handler.main({ id: VIEW_ID, ...changes }, sudo(), handlerMeta)).rejects.toThrow(
        BadRequestException,
      );

      expect(updateService.main).not.toHaveBeenCalled();
    });

    it('accepts a payload that repeats the current sharing', async () => {
      findByIdService.main.mockResolvedValueOnce(foreignShared());

      await handler.main(
        { id: VIEW_ID, name: 'Renamed', isShared: true, tenantId: T1 },
        sudo(),
        handlerMeta,
      );

      expect(writtenDelta()).toEqual({ id: VIEW_ID, name: 'Renamed' });
    });
  });

  describe('as iam.sudo on its own view', () => {
    it('keeps the full owner rights', async () => {
      findByIdService.main.mockResolvedValueOnce(row({ isShared: true, tenantId: T1 }));

      await handler.main(
        { id: VIEW_ID, isShared: false },
        account([TOOLS_TABLE_VIEW_SUDO_PERMISSION, 'iam.tag.get']),
        handlerMeta,
      );

      expect(writtenDelta()).toEqual({ id: VIEW_ID, isShared: false, tenantId: null });
    });
  });
});
