import { IamCreateBoundedContextsHandler } from '@app/iam/bounded-context/application/create/iam-create-bounded-contexts.handler.js';
import { IamCreatePermissionsHandler } from '@app/iam/permission/application/create/iam-create-permissions.handler.js';
import {
  BoundedContextDeclaration,
  SeederBoundedContext,
  SeederPermission,
} from '@aurorajs.dev/core-back';
import { DiscoveryService } from '@nestjs/core';
import { IamBoundedContextDeclarationCollector } from './iam-bounded-context-declaration-collector.service.js';

const toolsBoundedContext: SeederBoundedContext = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Tools',
  root: 'tools',
  sort: 1,
  isActive: true,
};
const hubBoundedContext: SeederBoundedContext = {
  id: '22222222-2222-4222-8222-222222222222',
  name: 'Hub',
  root: 'hub',
  sort: 2,
  isActive: true,
};
const toolsPermission: SeederPermission = {
  id: '33333333-3333-4333-8333-333333333333',
  name: 'tools.keyValue.get',
  boundedContextId: toolsBoundedContext.id,
  roleIds: [],
};
const hubPermission: SeederPermission = {
  id: '44444444-4444-4444-8444-444444444444',
  name: 'hub.application.get',
  boundedContextId: hubBoundedContext.id,
  roleIds: [],
};

describe('IamBoundedContextDeclarationCollector', () => {
  const boundedContextsHandler = { main: vi.fn() };
  const permissionsHandler = { main: vi.fn() };

  function buildCollector(instances: unknown[]): IamBoundedContextDeclarationCollector {
    const discovery = {
      getProviders: () => instances.map((instance) => ({ instance })),
    } as unknown as DiscoveryService;

    return new IamBoundedContextDeclarationCollector(
      discovery,
      boundedContextsHandler as unknown as IamCreateBoundedContextsHandler,
      permissionsHandler as unknown as IamCreatePermissionsHandler,
    );
  }

  beforeEach(() => {
    boundedContextsHandler.main.mockReset().mockResolvedValue(true);
    permissionsHandler.main.mockReset().mockResolvedValue(true);
  });

  it('writes nothing when no bounded context declares itself', async () => {
    await buildCollector([{ unrelated: true }]).onApplicationBootstrap();

    expect(boundedContextsHandler.main).not.toHaveBeenCalled();
    expect(permissionsHandler.main).not.toHaveBeenCalled();
  });

  it('upserts the concatenation of every declaration in one call per table', async () => {
    const collector = buildCollector([
      new BoundedContextDeclaration([toolsBoundedContext], [toolsPermission]),
      new BoundedContextDeclaration([hubBoundedContext], [hubPermission]),
    ]);

    await collector.onApplicationBootstrap();

    expect(boundedContextsHandler.main).toHaveBeenCalledTimes(1);
    expect(boundedContextsHandler.main).toHaveBeenCalledWith(
      [toolsBoundedContext, hubBoundedContext],
      {
        timezone: process.env.TZ,
        repositoryOptions: {
          conflictTarget: ['root'],
          conflictUpdateFields: ['name', 'sort', 'isActive'],
        },
      },
    );
    expect(permissionsHandler.main).toHaveBeenCalledTimes(1);
    expect(permissionsHandler.main).toHaveBeenCalledWith([toolsPermission, hubPermission], {
      timezone: process.env.TZ,
      repositoryOptions: {
        conflictTarget: ['name'],
        conflictUpdateFields: ['boundedContextId'],
      },
    });
  });

  it('starts the permission write only after the bounded-context write resolves', async () => {
    let resolveBoundedContexts!: (value: boolean) => void;
    boundedContextsHandler.main.mockReturnValue(
      new Promise<boolean>((resolve) => {
        resolveBoundedContexts = resolve;
      }),
    );
    const collector = buildCollector([
      new BoundedContextDeclaration([toolsBoundedContext], [toolsPermission]),
    ]);

    const booting = collector.onApplicationBootstrap();
    await new Promise((resolve) => setImmediate(resolve));

    expect(boundedContextsHandler.main).toHaveBeenCalledTimes(1);
    expect(permissionsHandler.main).not.toHaveBeenCalled();

    resolveBoundedContexts(true);
    await booting;

    expect(permissionsHandler.main).toHaveBeenCalledTimes(1);
  });

  it('rejects the boot and writes no permission when the bounded-context write fails', async () => {
    boundedContextsHandler.main.mockRejectedValue(new Error('bounded context upsert failed'));
    const collector = buildCollector([
      new BoundedContextDeclaration([toolsBoundedContext], [toolsPermission]),
    ]);

    await expect(collector.onApplicationBootstrap()).rejects.toThrow(
      'bounded context upsert failed',
    );

    expect(permissionsHandler.main).not.toHaveBeenCalled();
  });

  it('rejects the boot when the permission write fails', async () => {
    permissionsHandler.main.mockRejectedValue(new Error('permission upsert failed'));
    const collector = buildCollector([
      new BoundedContextDeclaration([toolsBoundedContext], [toolsPermission]),
    ]);

    await expect(collector.onApplicationBootstrap()).rejects.toThrow('permission upsert failed');
  });

  it('ignores providers that are not declarations, even when they look like one', async () => {
    const lookalike = { boundedContexts: [hubBoundedContext], permissions: [hubPermission] };
    const collector = buildCollector([
      undefined,
      lookalike,
      new BoundedContextDeclaration([toolsBoundedContext], [toolsPermission]),
    ]);

    await collector.onApplicationBootstrap();

    expect(boundedContextsHandler.main.mock.calls[0][0]).toEqual([toolsBoundedContext]);
    expect(permissionsHandler.main.mock.calls[0][0]).toEqual([toolsPermission]);
  });
});
