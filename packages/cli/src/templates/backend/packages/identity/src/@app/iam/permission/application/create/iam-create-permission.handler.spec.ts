import { IamAccount, IamCreatePermissionInput } from '@api/graphql.js';
import { IamPermissions } from '@app/iam/shared/index.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamFindPermissionByIdService } from '../find/iam-find-permission-by-id.service.js';
import { IamCreatePermissionHandler } from './iam-create-permission.handler.js';
import { IamCreatePermissionService } from './iam-create-permission.service.js';

const PERMISSION_ID = 'a1111111-a111-4111-8111-111111111111';
const ROLE_ID = 'b1111111-b111-4111-8111-111111111111';
const BOUNDED_CONTEXT_ID = 'e1111111-e111-4111-8111-111111111111';
const CALLER_ID = 'd0000000-0000-4000-8000-000000000000';

const buildPayload = (
  overrides: Partial<IamCreatePermissionInput> = {},
): IamCreatePermissionInput => ({
  id: PERMISSION_ID,
  name: 'sales.viewReports',
  boundedContextId: BOUNDED_CONTEXT_ID,
  roleIds: [],
  ...overrides,
});

const buildCurrentAccount = (overrides: Partial<IamAccount> = {}): IamAccount =>
  ({
    id: CALLER_ID,
    dPermissions: { all: ['p1', 'p2'] },
    ...overrides,
  }) as unknown as IamAccount;

describe('IamCreatePermissionHandler', () => {
  let handler: IamCreatePermissionHandler;
  let createService: { main: Mock };
  let findByIdService: { main: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    createService = { main: vi.fn().mockResolvedValue(undefined) };
    findByIdService = { main: vi.fn().mockResolvedValue({ id: PERMISSION_ID }) };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamCreatePermissionHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamCreatePermissionService, useValue: createService },
        { provide: IamFindPermissionByIdService, useValue: findByIdService },
      ],
    }).compile();

    handler = module.get<IamCreatePermissionHandler>(IamCreatePermissionHandler);
  });

  it('creates a permission with no roleIds without checking anything', async () => {
    await handler.main(buildPayload(), buildCurrentAccount());

    expect(createService.main).toHaveBeenCalledTimes(1);
  });

  it('rejects wiring the new permission to a role when the caller does not hold its own name', async () => {
    const payload = buildPayload({ name: 'iam.sudo', roleIds: [ROLE_ID] });
    const caller = buildCurrentAccount({ dPermissions: { all: ['p1'] } });

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientPermissionGrant' },
    });
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('allows wiring the new permission to a role when the caller already holds that exact name', async () => {
    const payload = buildPayload({ name: 'p1', roleIds: [ROLE_ID] });
    const caller = buildCurrentAccount({ dPermissions: { all: ['p1'] } });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(createService.main).toHaveBeenCalledTimes(1);
  });

  it('allows a SUDO caller to wire any new permission to a role', async () => {
    const payload = buildPayload({ name: 'iam.sudo', roleIds: [ROLE_ID] });
    const caller = buildCurrentAccount({ dPermissions: { all: [IamPermissions.SUDO] } });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(createService.main).toHaveBeenCalledTimes(1);
  });

  it('skips the guard when roleIds is absent from the payload', async () => {
    const payload = buildPayload({ name: 'iam.sudo', roleIds: undefined });
    const caller = buildCurrentAccount({ dPermissions: { all: ['p1'] } });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(createService.main).toHaveBeenCalledTimes(1);
  });
});
