import { IamAccount, IamTenant, IamUpdateTenantByIdInput } from '@api/graphql.js';
import { IamPermissions } from '@app/iam/shared/index.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamFindTenantByIdService } from '../find/iam-find-tenant-by-id.service.js';
import { IamGetTenantsService } from '../get/iam-get-tenants.service.js';
import { IamUpdateTenantByIdHandler } from './iam-update-tenant-by-id.handler.js';
import { IamUpdateTenantByIdService } from './iam-update-tenant-by-id.service.js';

const TENANT_ID = 'a1111111-a111-4111-8111-111111111111'; // T
const CHILD_ID = 'a1111111-a111-4111-8111-111111111112'; // F, child of T — caller does NOT hold it
const PARENT_HELD = '11111111-1111-4111-8111-111111111111'; // held parent
const PARENT_NOT_HELD = '22222222-2222-4222-8222-222222222222'; // S, another held-or-not parent
const ACCOUNT_TO_ADD = 'c1111111-c111-4111-8111-111111111111';
const CALLER_ID = 'd0000000-0000-4000-8000-000000000000';

// Represents the PERSISTED tenant `findByIdService.main` returns — typed against `IamTenant`
// (the read/aggregate shape), not `IamUpdateTenantByIdInput` (the client write contract, which
// excludes readOnly properties like `managedBy` by design).
const buildExisting = (overrides: Partial<IamTenant> = {}) => ({
  id: TENANT_ID,
  parentId: PARENT_HELD,
  name: 'Existing tenant',
  code: null,
  isActive: true,
  ...overrides,
});

const buildPayload = (
  overrides: Partial<IamUpdateTenantByIdInput> = {},
): IamUpdateTenantByIdInput => ({
  id: TENANT_ID,
  ...overrides,
});

const buildCaller = (overrides: Partial<IamAccount> = {}): IamAccount =>
  ({
    id: CALLER_ID,
    dPermissions: { all: ['p1'] },
    dTenants: [],
    ...overrides,
  }) as unknown as IamAccount;

describe('IamUpdateTenantByIdHandler — tenant-scope escalation guard', () => {
  let handler: IamUpdateTenantByIdHandler;
  let updateByIdService: { main: Mock };
  let findByIdService: { main: Mock };
  let getTenantsService: { main: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    updateByIdService = { main: vi.fn().mockResolvedValue(undefined) };
    findByIdService = { main: vi.fn().mockResolvedValue(buildExisting()) };
    getTenantsService = { main: vi.fn().mockResolvedValue([]) };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamUpdateTenantByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamUpdateTenantByIdService, useValue: updateByIdService },
        { provide: IamFindTenantByIdService, useValue: findByIdService },
        { provide: IamGetTenantsService, useValue: getTenantsService },
      ],
    }).compile();

    handler = module.get<IamUpdateTenantByIdHandler>(IamUpdateTenantByIdHandler);
  });

  it('rejects a caller without SUDO adding an account to a tenant outside their dTenants', async () => {
    const payload = buildPayload({ accountIds: [ACCOUNT_TO_ADD] });
    const caller = buildCaller({ dTenants: [PARENT_NOT_HELD] }); // does not hold TENANT_ID

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientTenantScope' },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('rejects a caller without SUDO re-parenting a tenant they do not hold', async () => {
    const payload = buildPayload({ parentId: PARENT_NOT_HELD });
    // Caller holds the NEW parent but not the tenant being moved (TENANT_ID).
    const caller = buildCaller({ dTenants: [PARENT_NOT_HELD] });

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientTenantScope' },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('rejects a caller without SUDO re-parenting a tenant they hold under a parent they do not hold', async () => {
    const payload = buildPayload({ parentId: PARENT_NOT_HELD });
    // Caller holds TENANT_ID (the tenant being moved) but not the new parent.
    const caller = buildCaller({ dTenants: [TENANT_ID] });

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientTenantScope' },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('allows a SUDO caller to add an account to a tenant outside their dTenants', async () => {
    const payload = buildPayload({ accountIds: [ACCOUNT_TO_ADD] });
    const caller = buildCaller({ dPermissions: { all: [IamPermissions.SUDO] }, dTenants: [] });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('allows a SUDO caller to re-parent a tenant they do not hold under a parent they do not hold', async () => {
    const payload = buildPayload({ parentId: PARENT_NOT_HELD });
    const caller = buildCaller({ dPermissions: { all: [IamPermissions.SUDO] }, dTenants: [] });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('allows a caller acting fully inside their own scope (holds tenant + both parents)', async () => {
    const payload = buildPayload({ accountIds: [ACCOUNT_TO_ADD], parentId: PARENT_NOT_HELD });
    const caller = buildCaller({ dTenants: [TENANT_ID, PARENT_HELD, PARENT_NOT_HELD] });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('does not fire the guard on an update that touches neither accountIds nor parentId', async () => {
    const payload = buildPayload({ name: 'Renamed' });
    const caller = buildCaller({ dTenants: [] }); // holds nothing — must still be allowed

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  // ── Subtree escalation via the loader's hasAddChildTenants expansion ─────────────────────

  it('rejects adding an account to a tenant whose subtree the caller does not fully hold (exploit: T held, child F not)', async () => {
    getTenantsService.main.mockResolvedValue([
      { id: TENANT_ID, parentId: PARENT_HELD },
      { id: CHILD_ID, parentId: TENANT_ID }, // F, a child of T the caller does not hold
    ]);
    const payload = buildPayload({ accountIds: [ACCOUNT_TO_ADD] });
    // Caller holds T directly but NOT its child F — a flagged account added here would gain F
    // at its next login (iam-account-loader.adapter.ts expansion), which the caller never held.
    const caller = buildCaller({ dTenants: [TENANT_ID] });

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientTenantScope' },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('rejects re-parenting a tenant whose subtree the caller does not fully hold, even when the new parent IS held (exploit: T + S held, child F not)', async () => {
    getTenantsService.main.mockResolvedValue([
      { id: TENANT_ID, parentId: PARENT_HELD },
      { id: CHILD_ID, parentId: TENANT_ID }, // F, a child of T
    ]);
    const payload = buildPayload({ parentId: PARENT_NOT_HELD }); // move T under S
    // Caller holds T (being moved) AND S (the new parent) — the OLD single-tenant check would
    // pass this. But T has child F the caller does not hold; moving T under S puts F under S
    // too, so any account flagged under S gains F at its next login.
    const caller = buildCaller({ dTenants: [TENANT_ID, PARENT_NOT_HELD] });

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientTenantScope' },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('allows adding an account when the caller holds T AND its entire subtree', async () => {
    getTenantsService.main.mockResolvedValue([
      { id: TENANT_ID, parentId: PARENT_HELD },
      { id: CHILD_ID, parentId: TENANT_ID },
    ]);
    const payload = buildPayload({ accountIds: [ACCOUNT_TO_ADD] });
    const caller = buildCaller({ dTenants: [TENANT_ID, CHILD_ID] });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('allows re-parenting when the caller holds T + its subtree + the new parent', async () => {
    getTenantsService.main.mockResolvedValue([
      { id: TENANT_ID, parentId: PARENT_HELD },
      { id: CHILD_ID, parentId: TENANT_ID },
    ]);
    const payload = buildPayload({ parentId: PARENT_NOT_HELD });
    const caller = buildCaller({ dTenants: [TENANT_ID, CHILD_ID, PARENT_NOT_HELD] });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('allows a SUDO caller to add an account even when T has a subtree the caller does not hold', async () => {
    getTenantsService.main.mockResolvedValue([
      { id: TENANT_ID, parentId: PARENT_HELD },
      { id: CHILD_ID, parentId: TENANT_ID },
    ]);
    const payload = buildPayload({ accountIds: [ACCOUNT_TO_ADD] });
    const caller = buildCaller({ dPermissions: { all: [IamPermissions.SUDO] }, dTenants: [] });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  // ── An empty accountIds must not skip the tenant-scope guard ─────────────────────────────

  it('rejects a caller without SUDO sending an EMPTY accountIds for a tenant outside their scope', async () => {
    const payload = buildPayload({ accountIds: [] });
    const caller = buildCaller({ dTenants: [PARENT_NOT_HELD] }); // does not hold TENANT_ID

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { statusCode: 401, translation: 'iam.error.insufficientTenantScope' },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('allows a caller holding the tenant to clear its memberships with an empty accountIds', async () => {
    const payload = buildPayload({ accountIds: [] });
    const caller = buildCaller({ dTenants: [TENANT_ID] });

    await expect(handler.main(payload, caller)).resolves.toBeDefined();
    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });
});

describe('IamUpdateTenantByIdHandler — managed record guard (T-201 design D3)', () => {
  let handler: IamUpdateTenantByIdHandler;
  let updateByIdService: { main: Mock };
  let findByIdService: { main: Mock };
  let getTenantsService: { main: Mock };
  let eventEmitter: { emit: Mock };

  beforeEach(async () => {
    updateByIdService = { main: vi.fn().mockResolvedValue(undefined) };
    findByIdService = { main: vi.fn().mockResolvedValue(buildExisting()) };
    getTenantsService = { main: vi.fn().mockResolvedValue([]) };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamUpdateTenantByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamUpdateTenantByIdService, useValue: updateByIdService },
        { provide: IamFindTenantByIdService, useValue: findByIdService },
        { provide: IamGetTenantsService, useValue: getTenantsService },
      ],
    }).compile();

    handler = module.get<IamUpdateTenantByIdHandler>(IamUpdateTenantByIdHandler);
  });

  it('rejects an update on a managed record when the caller declares NO identity', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({ managedBy: 'business-partner-portal' }),
    );

    await expect(
      handler.main(buildPayload({ name: 'Renamed' }), buildCaller()),
    ).rejects.toMatchObject({
      response: {
        translation: 'iam.error.managedRecordLocked',
        placeholders: { managedBy: 'business-partner-portal' },
      },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('rejects an update on a managed record when the caller declares a DIFFERENT identity', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({ managedBy: 'business-partner-portal' }),
    );

    await expect(
      handler.main(buildPayload({ name: 'Renamed' }), buildCaller(), undefined, {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
        meta: { managedBy: 'other-module' },
      }),
    ).rejects.toMatchObject({
      response: { translation: 'iam.error.managedRecordLocked' },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('proceeds when the caller declares the SAME identity as the managed record', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({ managedBy: 'business-partner-portal' }),
    );

    await handler.main(buildPayload({ name: 'Renamed' }), buildCaller(), undefined, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      meta: { managedBy: 'business-partner-portal' },
    });

    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('proceeds when the record has managedBy = null, regardless of caller identity', async () => {
    findByIdService.main.mockResolvedValueOnce(buildExisting({ managedBy: null }));

    await handler.main(buildPayload({ name: 'Renamed' }), buildCaller());

    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
  });

  it('fires the managed-record guard BEFORE the tenant-scope escalation guard', async () => {
    findByIdService.main.mockResolvedValueOnce(
      buildExisting({ managedBy: 'business-partner-portal' }),
    );
    // Would ALSO fail the tenant-scope guard (caller holds nothing) — asserting
    // managedRecordLocked (not insufficientTenantScope) proves ordering.
    const payload = buildPayload({ accountIds: [ACCOUNT_TO_ADD] });
    const caller = buildCaller({ dTenants: [] });

    await expect(handler.main(payload, caller)).rejects.toMatchObject({
      response: { translation: 'iam.error.managedRecordLocked' },
    });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('strips aggregation/limit/offset/order from the constraint before the guard lookup, but NOT from the final re-fetch (T-201 CRITICAL)', async () => {
    const constraint = {
      where: { code: { eq: 'acme' } },
      relations: { parent: true },
      aggregation: { fields: [{ fn: 'count', field: 'id', as: 'value' }] },
      limit: 1,
      offset: 0,
      order: [{ field: 'id', dir: 'asc' }],
    };
    const payload = buildPayload({ name: 'Renamed' });
    const caller = buildCaller();

    await handler.main(payload, caller, constraint as never);

    // Call 1 — the guard's own lookup: aggregation/limit/offset/order stripped, where/relations kept.
    expect(findByIdService.main).toHaveBeenNthCalledWith(
      1,
      TENANT_ID,
      { where: constraint.where, relations: constraint.relations },
      undefined,
    );
    // Call 2 — the post-update re-fetch that builds the response: NOT the guard's lookup, left as-is.
    expect(findByIdService.main).toHaveBeenNthCalledWith(2, TENANT_ID, constraint, undefined);
  });
});

describe('IamUpdateTenantByIdHandler — managedBy readonly guard (T-201)', () => {
  let handler: IamUpdateTenantByIdHandler;
  let updateByIdService: { main: Mock };
  let findByIdService: { main: Mock };
  let getTenantsService: { main: Mock };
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
    updateByIdService = { main: vi.fn().mockResolvedValue(undefined) };
    findByIdService = { main: vi.fn().mockResolvedValue(buildExisting()) };
    getTenantsService = { main: vi.fn().mockResolvedValue([]) };
    eventEmitter = { emit: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamUpdateTenantByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamUpdateTenantByIdService, useValue: updateByIdService },
        { provide: IamFindTenantByIdService, useValue: findByIdService },
        { provide: IamGetTenantsService, useValue: getTenantsService },
      ],
    }).compile();

    handler = module.get<IamUpdateTenantByIdHandler>(IamUpdateTenantByIdHandler);
  });

  // managedBy is a derived, server-only column (T-201 design D2) — a client cannot reassign it
  // through an update-by-id request either.
  it('rejects a client-supplied managedBy on update', async () => {
    const payload = {
      ...buildPayload(),
      managedBy: 'client-hacked',
    } as IamUpdateTenantByIdInput;

    await expect(handler.main(payload, buildCaller())).rejects.toMatchObject(
      readonlyRejection('managedBy'),
    );
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });
});
