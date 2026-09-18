// SYNTHESIZED — no real test exists for this handler shape yet; follows
// catalyst-backend-testing's write/read handler template (Test.createTestingModule +
// service mock via useValue, no DB, no HTTP).
import { Test } from '@nestjs/testing';

import { IamGetPermissionsService } from '@app/iam/permission';

import { IamGetPermissionsWithoutRoleHandler } from './iam-get-permissions-without-role.handler';

describe('IamGetPermissionsWithoutRoleHandler', () => {
  let handler: IamGetPermissionsWithoutRoleHandler;
  const getPermissionsService = { main: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        IamGetPermissionsWithoutRoleHandler,
        { provide: IamGetPermissionsService, useValue: getPermissionsService },
      ],
    }).compile();

    handler = moduleRef.get(IamGetPermissionsWithoutRoleHandler);
  });

  it('requests the roles and boundedContext relations, eager-loaded, from the permission read', async () => {
    getPermissionsService.main.mockResolvedValue([]);

    await handler.main();

    expect(getPermissionsService.main).toHaveBeenCalledWith({
      relations: { roles: true, boundedContext: true },
    });
  });

  it('reports a permission that has NO role assigned', async () => {
    getPermissionsService.main.mockResolvedValue([
      {
        id: 'perm-1',
        name: 'partner.supplier.create',
        boundedContext: { name: 'Partner' },
        roles: [],
      },
    ]);

    const result = await handler.main();

    expect(result).toEqual([
      { boundedContextName: 'Partner', permissionNames: ['partner.supplier.create'] },
    ]);
  });

  it('does NOT report a permission that has at least one role assigned', async () => {
    getPermissionsService.main.mockResolvedValue([
      {
        id: 'perm-2',
        name: 'partner.supplier.get',
        boundedContext: { name: 'Partner' },
        roles: [{ id: 'role-1', name: 'Admin' }],
      },
    ]);

    const result = await handler.main();

    expect(result).toEqual([]);
  });

  it('groups unassigned permissions by their bounded context, keeping unrelated groups apart', async () => {
    getPermissionsService.main.mockResolvedValue([
      {
        id: 'perm-1',
        name: 'partner.supplier.create',
        boundedContext: { name: 'Partner' },
        roles: [],
      },
      {
        id: 'perm-2',
        name: 'partner.supplier.get',
        boundedContext: { name: 'Partner' },
        roles: [{ id: 'role-1', name: 'Admin' }],
      },
      {
        id: 'perm-3',
        name: 'iam.tag.access',
        boundedContext: { name: 'Iam' },
        roles: [],
      },
      {
        id: 'perm-4',
        name: 'partner.supplier.delete',
        boundedContext: { name: 'Partner' },
        roles: [],
      },
    ]);

    const result = await handler.main();

    expect(result).toEqual([
      {
        boundedContextName: 'Partner',
        permissionNames: ['partner.supplier.create', 'partner.supplier.delete'],
      },
      { boundedContextName: 'Iam', permissionNames: ['iam.tag.access'] },
    ]);
  });

  it('says every permission is assigned when the read returns none unassigned', async () => {
    getPermissionsService.main.mockResolvedValue([
      {
        id: 'perm-2',
        name: 'partner.supplier.get',
        boundedContext: { name: 'Partner' },
        roles: [{ id: 'role-1', name: 'Admin' }],
      },
    ]);

    const result = await handler.main();

    expect(result).toEqual([]);
  });
});
