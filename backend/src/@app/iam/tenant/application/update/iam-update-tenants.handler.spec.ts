import { IamAccount, IamUpdateTenantsInput } from '@api/graphql.js';
import { IamPermissions } from '@app/iam/shared/index.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamGetTenantsService } from '../get/iam-get-tenants.service.js';
import { IamUpdateTenantsHandler } from './iam-update-tenants.handler.js';
import { IamUpdateTenantsService } from './iam-update-tenants.service.js';

const PARENT_ID = '11111111-1111-4111-8111-111111111111';
const CALLER_ID = 'd0000000-0000-4000-8000-000000000000';

const buildCaller = (overrides: Partial<IamAccount> = {}): IamAccount =>
  ({
    id: CALLER_ID,
    dPermissions: { all: ['p1'] },
    dTenants: [],
    ...overrides,
  }) as unknown as IamAccount;

describe('IamUpdateTenantsHandler — bulk parentId escalation guard', () => {
  let handler: IamUpdateTenantsHandler;
  let updateService: { main: Mock };
  let getService: { main: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    updateService = { main: vi.fn().mockResolvedValue(undefined) };
    getService = { main: vi.fn().mockResolvedValue([]) };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamUpdateTenantsHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamUpdateTenantsService, useValue: updateService },
        { provide: IamGetTenantsService, useValue: getService },
      ],
    }).compile();

    handler = module.get<IamUpdateTenantsHandler>(IamUpdateTenantsHandler);
  });

  it('rejects a bulk update carrying parentId from a caller without SUDO', async () => {
    const payload: IamUpdateTenantsInput = { parentId: PARENT_ID };
    const caller = buildCaller({ dTenants: [PARENT_ID] });

    await expect(
      handler.main(payload, caller, { where: { isActive: { eq: true } } }),
    ).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientTenantScope' },
    });
    expect(updateService.main).not.toHaveBeenCalled();
  });

  it('allows a SUDO caller to bulk-update parentId', async () => {
    const payload: IamUpdateTenantsInput = { parentId: PARENT_ID };
    const caller = buildCaller({ dPermissions: { all: [IamPermissions.SUDO] } });

    await expect(
      handler.main(payload, caller, { where: { isActive: { eq: true } } }),
    ).resolves.toBeDefined();
    expect(updateService.main).toHaveBeenCalledTimes(1);
  });

  it('allows a bulk update that does not touch parentId, regardless of caller scope', async () => {
    const payload: IamUpdateTenantsInput = { isActive: false };
    const caller = buildCaller({ dTenants: [] });

    await expect(
      handler.main(payload, caller, { where: { isActive: { eq: true } } }),
    ).resolves.toBeDefined();
    expect(updateService.main).toHaveBeenCalledTimes(1);
  });
});

describe('IamUpdateTenantsHandler — managed record guard (T-201 design D4)', () => {
  let handler: IamUpdateTenantsHandler;
  let updateService: { main: Mock };
  let getService: { main: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    updateService = { main: vi.fn().mockResolvedValue(undefined) };
    getService = { main: vi.fn().mockResolvedValue([]) };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamUpdateTenantsHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamUpdateTenantsService, useValue: updateService },
        { provide: IamGetTenantsService, useValue: getService },
      ],
    }).compile();

    handler = module.get<IamUpdateTenantsHandler>(IamUpdateTenantsHandler);
  });

  it('rejects a bulk update whose filter matches a foreign-managed tenant', async () => {
    getService.main.mockResolvedValueOnce([{ id: 'x', managedBy: 'business-partner-portal' }]);

    await expect(
      handler.main({ isActive: true }, buildCaller(), { where: { id: { in: ['x'] } } }),
    ).rejects.toMatchObject({
      response: { translation: 'iam.error.managedRecordLockedBulk' },
    });
    expect(updateService.main).not.toHaveBeenCalled();
  });

  it('still rejects with constraint: { limit: 0 } — pagination cannot hide a managed record', async () => {
    getService.main.mockResolvedValueOnce([{ id: 'x', managedBy: 'business-partner-portal' }]);

    await expect(
      handler.main(
        { isActive: true },
        buildCaller(),
        { where: { id: { in: ['x'] } } },
        { limit: 0 },
      ),
    ).rejects.toMatchObject({
      response: { translation: 'iam.error.managedRecordLockedBulk' },
    });
    expect(updateService.main).not.toHaveBeenCalled();
  });

  it('still rejects with a large constraint offset — pagination cannot hide a managed record', async () => {
    getService.main.mockResolvedValueOnce([{ id: 'x', managedBy: 'business-partner-portal' }]);

    await expect(
      handler.main(
        { isActive: true },
        buildCaller(),
        { where: { id: { in: ['x'] } } },
        { offset: 999999 },
      ),
    ).rejects.toMatchObject({
      response: { translation: 'iam.error.managedRecordLockedBulk' },
    });
    expect(updateService.main).not.toHaveBeenCalled();
  });

  it('proceeds when the filter matches only IAM-managed rows (managedBy = null)', async () => {
    getService.main.mockResolvedValueOnce([]); // the bounded offender read finds nothing
    getService.main.mockResolvedValueOnce([{ id: 'x' }]); // the final read

    await handler.main({ isActive: true }, buildCaller(), { where: { id: { in: ['x'] } } });

    expect(updateService.main).toHaveBeenCalledTimes(1);
    // Removing or bypassing the guard would collapse this into a SINGLE getService call (the
    // final read alone) — asserting the FIRST call's exact shape proves the offender check ran.
    expect(getService.main).toHaveBeenNthCalledWith(
      1,
      { where: { and: [{ id: { in: ['x'] } }, { managedBy: { isNull: false } }] }, limit: 1 },
      undefined,
      undefined,
    );
    expect(getService.main).toHaveBeenCalledTimes(2);
  });

  it('proceeds when the caller declares the SAME identity as every matched managed row', async () => {
    getService.main.mockResolvedValueOnce([]); // offender read: no FOREIGN-managed row for this caller
    getService.main.mockResolvedValueOnce([{ id: 'x', managedBy: 'business-partner-portal' }]);

    await handler.main(
      { isActive: true },
      buildCaller(),
      { where: { id: { in: ['x'] } } },
      undefined,
      {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
        meta: { managedBy: 'business-partner-portal' },
      },
    );

    expect(updateService.main).toHaveBeenCalledTimes(1);
    // Would fail if the guard stopped excluding the caller's OWN identity from the offender
    // filter (e.g. `ne` flipped to `eq`) — the offender read would then wrongly match this
    // caller's own managed row.
    expect(getService.main).toHaveBeenNthCalledWith(
      1,
      {
        where: {
          and: [
            { id: { in: ['x'] } },
            {
              and: [
                { managedBy: { isNull: false } },
                { managedBy: { ne: 'business-partner-portal' } },
              ],
            },
          ],
        },
        limit: 1,
      },
      undefined,
      expect.objectContaining({ meta: { managedBy: 'business-partner-portal' } }),
    );
  });

  it('the offender read is bounded to limit:1, composes the caller where AND the foreign-managed predicate, and drops the caller constraint windowing', async () => {
    getService.main.mockResolvedValueOnce([]);
    getService.main.mockResolvedValueOnce([]);

    await handler.main(
      { isActive: true },
      buildCaller(),
      { where: { isActive: { eq: true } } },
      { limit: 10, offset: 999999, order: [{ field: 'name', dir: 'asc' }] },
    );

    const [offenderStatement, offenderConstraint] = getService.main.mock.calls[0];
    expect(offenderStatement).toEqual({
      where: { and: [{ isActive: { eq: true } }, { managedBy: { isNull: false } }] },
      limit: 1,
    });
    expect(offenderConstraint).toEqual({});
  });
});

describe('IamUpdateTenantsHandler — managedBy readonly guard (T-201)', () => {
  let handler: IamUpdateTenantsHandler;
  let updateService: { main: Mock };
  let getService: { main: Mock };
  let eventEmitter: { emit: Mock };

  /**
   * Asserting only the exception class would also pass for any other 400 (a type or
   * null-element failure); the message binds the assertion to the readonly gate
   * (`buildReadonlyFieldRejectedMessage` in `type-handler.types.ts`).
   */
  const readonlyRejection = (field: string) => ({
    response: {
      message: expect.arrayContaining([
        expect.stringMatching(new RegExp(`^${field}: property is readonly`)),
      ]),
    },
  });

  beforeEach(async () => {
    updateService = { main: vi.fn().mockResolvedValue(undefined) };
    getService = { main: vi.fn().mockResolvedValue([]) };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamUpdateTenantsHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamUpdateTenantsService, useValue: updateService },
        { provide: IamGetTenantsService, useValue: getService },
      ],
    }).compile();

    handler = module.get<IamUpdateTenantsHandler>(IamUpdateTenantsHandler);
  });

  // managedBy is a derived, server-only column (T-201 design D2) — no bulk-update path may
  // reassign it.
  it('rejects a client-supplied managedBy on bulk update', async () => {
    const payload = {
      isActive: true,
      managedBy: 'client-hacked',
    } as IamUpdateTenantsInput;

    await expect(
      handler.main(payload, buildCaller(), { where: { id: { in: ['x'] } } }),
    ).rejects.toMatchObject(readonlyRejection('managedBy'));
    expect(updateService.main).not.toHaveBeenCalled();
  });
});
