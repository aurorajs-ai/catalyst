import { IamAccount, IamPermission, IamRole, IamUpdatePermissionByIdInput } from '@api/graphql.js';
import { IamPermissions } from '@app/iam/shared/index.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamFindPermissionByIdService } from '../find/iam-find-permission-by-id.service.js';
import { IamUpdatePermissionByIdHandler } from './iam-update-permission-by-id.handler.js';
import { IamUpdatePermissionByIdService } from './iam-update-permission-by-id.service.js';

const PERMISSION_ID = 'a1111111-a111-4111-8111-111111111111';
const ROLE_ID_HELD = 'b1111111-b111-4111-8111-111111111111';
const CALLER_ID = 'd0000000-0000-4000-8000-000000000000';

// `roles` overrides only the field the guard reads (id) — the fixture stays close to the real
// read-handler shape without forcing every test to fill in unrelated IamRole columns.
type ExistingPermissionOverrides = Partial<Omit<IamPermission, 'roles'>> & {
  roles?: Array<Pick<IamRole, 'id'>>;
};

const buildExisting = (overrides: ExistingPermissionOverrides = {}): IamPermission =>
  ({
    id: PERMISSION_ID,
    name: 'sales.viewReports',
    roles: [],
    ...overrides,
  }) as unknown as IamPermission;

const buildPayload = (
  overrides: Partial<IamUpdatePermissionByIdInput> = {},
): IamUpdatePermissionByIdInput => ({
  id: PERMISSION_ID,
  ...overrides,
});

const buildCurrentAccount = (overrides: Partial<IamAccount> = {}): IamAccount =>
  ({
    id: CALLER_ID,
    dPermissions: { all: ['p1', 'p2'] },
    ...overrides,
  }) as unknown as IamAccount;

describe('IamUpdatePermissionByIdHandler', () => {
  let handler: IamUpdatePermissionByIdHandler;
  let updateByIdService: { main: Mock };
  let findByIdService: { main: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    updateByIdService = { main: vi.fn().mockResolvedValue(undefined) };
    findByIdService = { main: vi.fn().mockResolvedValue(buildExisting()) };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamUpdatePermissionByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamUpdatePermissionByIdService, useValue: updateByIdService },
        { provide: IamFindPermissionByIdService, useValue: findByIdService },
      ],
    }).compile();

    handler = module.get<IamUpdatePermissionByIdHandler>(IamUpdatePermissionByIdHandler);
  });

  it('updates a permission with no roleIds and no rename without checking anything', async () => {
    await handler.main(
      buildPayload({ boundedContextId: 'e1111111-e111-4111-8111-111111111111' }),
      buildCurrentAccount(),
    );

    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('rejects adding a role when the caller does not hold the permission being wired to it', async () => {
    findByIdService.main.mockResolvedValueOnce(buildExisting({ roles: [] }));

    const payload = buildPayload({ roleIds: [ROLE_ID_HELD] });
    const caller = buildCurrentAccount({ dPermissions: { all: ['p1'] } });

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientPermissionGrant' },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('allows adding a role when the caller holds the permission being wired to it', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({ name: 'sales.viewReports', roles: [] }),
    );

    const payload = buildPayload({ roleIds: [ROLE_ID_HELD] });
    const caller = buildCurrentAccount({ dPermissions: { all: ['sales.viewReports'] } });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('allows a SUDO caller to add any role regardless of the permission name', async () => {
    findByIdService.main.mockResolvedValueOnce(buildExisting({ roles: [] }));

    const payload = buildPayload({ roleIds: [ROLE_ID_HELD] });
    const caller = buildCurrentAccount({ dPermissions: { all: [IamPermissions.SUDO] } });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('allows a removal-only roleIds update regardless of the permission name', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({ name: 'sales.viewReports', roles: [{ id: ROLE_ID_HELD }] }),
    );

    // roleIds narrower than the permission's current roles — nothing is ADDED.
    const payload = buildPayload({ roleIds: [] });
    const caller = buildCurrentAccount({ dPermissions: { all: ['p1'] } });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('rejects renaming a permission to a name the caller does not hold', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({ name: 'sales.viewReports', roles: [] }),
    );

    const payload = buildPayload({ name: 'iam.sudo' });
    const caller = buildCurrentAccount({ dPermissions: { all: ['sales.viewReports'] } });

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientPermissionGrant' },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('allows renaming a permission to a name the caller already holds', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({ name: 'sales.viewReports', roles: [] }),
    );

    const payload = buildPayload({ name: 'sales.editReports' });
    const caller = buildCurrentAccount({ dPermissions: { all: ['sales.editReports'] } });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('allows a SUDO caller to rename a permission to any name', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({ name: 'sales.viewReports', roles: [] }),
    );

    const payload = buildPayload({ name: 'iam.sudo' });
    const caller = buildCurrentAccount({ dPermissions: { all: [IamPermissions.SUDO] } });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('does not treat resending the SAME name as a rename', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({ name: 'sales.viewReports', roles: [] }),
    );

    const payload = buildPayload({ name: 'sales.viewReports' });
    const caller = buildCurrentAccount({ dPermissions: { all: ['p1'] } }); // holds neither name

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('loads the permission with the roles relation merged onto the caller-supplied constraint', async () => {
    await handler.main(buildPayload({ roleIds: [] }), buildCurrentAccount(), {
      where: { deletedAt: { eq: null } },
      relations: { someUnrelatedRelation: true },
    });

    const [, fetchConstraint] = findByIdService.main.mock.calls[0];
    expect(fetchConstraint.relations).toEqual({
      someUnrelatedRelation: true,
      roles: true,
    });
    expect(fetchConstraint.where).toEqual({ deletedAt: { eq: null } });
  });
});
