import { IamAccount, IamCreatePermissionRoleInput } from '@api/graphql.js';
import { IamGetPermissionsService } from '@app/iam/permission/index.js';
import { IamPermissions } from '@app/iam/shared/index.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamCreatePermissionsRolesHandler } from './iam-create-permissions-roles.handler.js';
import { IamCreatePermissionsRolesService } from './iam-create-permissions-roles.service.js';

const ROLE_ID = 'a1111111-a111-4111-8111-111111111111';
const PERMISSION_ID_HELD = 'b1111111-b111-4111-8111-111111111111';
const PERMISSION_ID_FORBIDDEN = 'b2222222-b222-4222-8222-222222222222';
const PERMISSION_ID_DANGLING = 'b3333333-b333-4333-8333-333333333333';
const CALLER_ID = 'd0000000-0000-4000-8000-000000000000';

const buildRow = (permissionId: string): IamCreatePermissionRoleInput =>
  ({ permissionId, roleId: ROLE_ID }) as unknown as IamCreatePermissionRoleInput;

const buildCurrentAccount = (permissions: string[]): IamAccount =>
  ({ id: CALLER_ID, dPermissions: { all: permissions } }) as unknown as IamAccount;

describe('IamCreatePermissionsRolesHandler — privilege-escalation guard (BR-IAM-ROLE-003)', () => {
  let handler: IamCreatePermissionsRolesHandler;
  let createService: { main: Mock };
  let getPermissionsService: { main: Mock };

  beforeEach(async () => {
    createService = { main: vi.fn().mockResolvedValue(undefined) };
    getPermissionsService = { main: vi.fn().mockResolvedValue([]) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamCreatePermissionsRolesHandler,
        { provide: EventEmitter2, useValue: { emit: vi.fn() } },
        { provide: IamCreatePermissionsRolesService, useValue: createService },
        { provide: IamGetPermissionsService, useValue: getPermissionsService },
      ],
    }).compile();

    handler = module.get(IamCreatePermissionsRolesHandler);
  });

  it('rejects when a caller without SUDO grants a permission they do not hold', async () => {
    getPermissionsService.main.mockResolvedValueOnce([
      { id: PERMISSION_ID_FORBIDDEN, name: 'iam.sudo' },
    ]);

    await expect(
      handler.main([buildRow(PERMISSION_ID_FORBIDDEN)], buildCurrentAccount(['p1'])),
    ).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientRolePermissions' },
    });
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('rejects (fail closed) when a permission id does not resolve to any permission', async () => {
    getPermissionsService.main.mockResolvedValueOnce([{ id: PERMISSION_ID_HELD, name: 'p1' }]);

    const payload = [buildRow(PERMISSION_ID_HELD), buildRow(PERMISSION_ID_DANGLING)];

    await expect(handler.main(payload, buildCurrentAccount(['p1']))).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientRolePermissions' },
    });
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('creates the rows when the caller holds every granted permission, looking up distinct ids once', async () => {
    getPermissionsService.main.mockResolvedValueOnce([{ id: PERMISSION_ID_HELD, name: 'p1' }]);

    const payload = [buildRow(PERMISSION_ID_HELD), buildRow(PERMISSION_ID_HELD)];

    await expect(handler.main(payload, buildCurrentAccount(['p1']))).resolves.toBe(true);

    expect(getPermissionsService.main).toHaveBeenCalledTimes(1);
    const [queryStatement] = getPermissionsService.main.mock.calls[0];
    expect(queryStatement.where).toEqual({ id: { in: [PERMISSION_ID_HELD] } });
    expect(createService.main).toHaveBeenCalledTimes(1);
    expect(createService.main.mock.calls[0][0]).toEqual(payload);
  });

  it('lets a SUDO caller grant any permission without looking permissions up', async () => {
    const payload = [buildRow(PERMISSION_ID_FORBIDDEN)];

    await expect(handler.main(payload, buildCurrentAccount([IamPermissions.SUDO]))).resolves.toBe(
      true,
    );

    expect(getPermissionsService.main).not.toHaveBeenCalled();
    expect(createService.main).toHaveBeenCalledTimes(1);
  });

  it('calls the service without any lookup for an empty payload', async () => {
    await expect(handler.main([], buildCurrentAccount(['p1']))).resolves.toBe(true);

    expect(getPermissionsService.main).not.toHaveBeenCalled();
    expect(createService.main).toHaveBeenCalledTimes(1);
  });
});
