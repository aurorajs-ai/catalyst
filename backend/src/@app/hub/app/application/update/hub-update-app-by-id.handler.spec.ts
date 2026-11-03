// SYNTHESIZED — first test for HubUpdateAppByIdHandler.
// Reconcile when additional real handler tests land in catalyst.
import { ForbiddenException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';

import { HubFindAppByIdService, HubUpdateAppByIdService } from '@app/hub/app/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { OAUTH_APPLICATION_PROVISIONER } from '@bridges/o-auth/application/index.js';
import { HubUpdateAppByIdHandler } from './hub-update-app-by-id.handler.js';

// Valid UUIDs required because @Sanitize (id type-handler) validates UUID format before main() runs.
const APP_ID = 'a1b2c3d4-0000-4000-a000-000000000001';
const OAUTH_APP_ID = 'a1b2c3d4-0000-4000-a000-000000000002';
const ATTACKER_APP_ID = 'deadbeef-0000-4000-a000-000000000099';

describe('HubUpdateAppByIdHandler — immutability strip', () => {
  let handler: HubUpdateAppByIdHandler;

  const updateByIdService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() }; // MANDATORY — @EmitEvent reads this.eventEmitter
  const TX = Symbol('drizzle-tx');
  const provisioner = { setActive: vi.fn() };
  const db = { transaction: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    provisioner.setActive.mockResolvedValue(undefined);
    db.transaction.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) =>
      callback(TX),
    );

    const moduleRef = await Test.createTestingModule({
      providers: [
        HubUpdateAppByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: HubUpdateAppByIdService, useValue: updateByIdService },
        { provide: HubFindAppByIdService, useValue: findByIdService },
        { provide: OAUTH_APPLICATION_PROVISIONER, useValue: provisioner },
        { provide: DRIZZLE_CONNECTION, useValue: db },
      ],
    }).compile();

    handler = moduleRef.get(HubUpdateAppByIdHandler);
  });

  // ── Eager-load stripping on the WRITE path (security review F1) ──────────────────────────────
  // The four HUB READ paths already strip `relations`/`include` via hubSanitizeEagerLoads.
  // hubUpdateAppById passed `constraint` straight through, and that stopped being harmless the
  // moment `HubApp.accounts` became a resolvable relation: `application` only ever leaked a
  // bcrypt hash, but `IamAccount` declares NO masked-type scalar, so an eager load returns the
  // whole row — `email`, `username` and `dPermissions`, the flattened permission tree — to a
  // caller holding nothing but `hub.app.update`.
  //
  // EVERY service call, not just the find. Judgment Day round 2: these assertions used to read
  // only `findByIdService.main.mock.calls` while `updateByIdService.main` receives the same
  // constraint — deleting `safeConstraint` from the update call left them green. A new service
  // call that takes the constraint must be added to this collector, or it is unguarded.
  function constraintsPassedToEveryService(): unknown[] {
    return [
      ...findByIdService.main.mock.calls.map((call: unknown[]) => call[1]),
      ...updateByIdService.main.mock.calls.map((call: unknown[]) => call[1]),
    ];
  }

  it('(sec-1) strips DSL `relations` from constraint on every service call', async () => {
    findByIdService.main.mockResolvedValue({ id: APP_ID, code: 'c', name: 'n' });

    await handler.main(
      { id: APP_ID, name: 'Updated' },
      { relations: { accounts: { relations: { user: true } } } } as never,
      { timezone: 'UTC' },
    );

    // two find calls (pre-read + post-write re-read) plus the update call
    const constraints = constraintsPassedToEveryService();
    expect(constraints).toHaveLength(3);
    for (const constraint of constraints) {
      expect(constraint).not.toHaveProperty('relations');
    }
  });

  it('(sec-2) strips legacy `include` from constraint on every service call', async () => {
    findByIdService.main.mockResolvedValue({ id: APP_ID, code: 'c', name: 'n' });

    await handler.main({ id: APP_ID, name: 'Updated' }, { include: ['accounts'] } as never, {
      timezone: 'UTC',
    });

    const constraints = constraintsPassedToEveryService();
    expect(constraints).toHaveLength(3);
    for (const constraint of constraints) {
      expect(constraint).not.toHaveProperty('include');
    }
  });

  it('(pres-1) preserves `where` after stripping the eager-load keys, on every service call', async () => {
    findByIdService.main.mockResolvedValue({ id: APP_ID, code: 'c', name: 'n' });

    await handler.main(
      { id: APP_ID, name: 'Updated' },
      { relations: { accounts: true }, where: { isActive: true } } as never,
      { timezone: 'UTC' },
    );

    const constraints = constraintsPassedToEveryService();
    expect(constraints).toHaveLength(3);
    for (const constraint of constraints) {
      expect(constraint).toEqual({ where: { isActive: true } });
    }
  });

  // One it() per immutable field so a single-strip regression pinpoints which field broke.
  it('strips code from the payload before calling the update service', async () => {
    const persistedApp = {
      id: APP_ID,
      code: 'my-satellite',
      name: 'My Satellite',
      description: null,
      url: 'https://my-satellite.example.com',
      icon: null,
      color: null,
      sort: null,
      applicationId: OAUTH_APP_ID,
      isActive: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: null,
      deletedAt: null,
    };

    // First call: fetch-to-check-existence; Second call: fetch-to-return-updated-entity
    findByIdService.main.mockResolvedValue(persistedApp);

    const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

    // Payload carries a code different from the persisted one —
    // the strip must prevent it from ever reaching the update service.
    const payload = {
      id: APP_ID,
      code: 'attacker-supplied-code', // must be stripped before Obj.diff
      name: 'Updated Name',
      isActive: false,
    };

    await handler.main(payload, undefined, handlerMeta);

    const receivedPayload = updateByIdService.main.mock.calls[0][0] as Record<string, unknown>;
    expect(receivedPayload).not.toHaveProperty('code');

    // Mutated fields must still pass through
    expect(receivedPayload).toMatchObject({
      id: APP_ID,
      name: 'Updated Name',
      isActive: false,
    });
  });

  it('strips applicationId from the payload before calling the update service', async () => {
    const persistedApp = {
      id: APP_ID,
      code: 'my-satellite',
      name: 'My Satellite',
      description: null,
      url: 'https://my-satellite.example.com',
      icon: null,
      color: null,
      sort: null,
      applicationId: OAUTH_APP_ID,
      isActive: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: null,
      deletedAt: null,
    };

    findByIdService.main.mockResolvedValue(persistedApp);

    const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

    // UUID is syntactically valid so @Sanitize (id type-handler) does not reject the payload.
    const payload = {
      id: APP_ID,
      applicationId: ATTACKER_APP_ID, // must be stripped — different from persisted OAUTH_APP_ID
      name: 'Updated Name',
    };

    await handler.main(payload, undefined, handlerMeta);

    const receivedPayload = updateByIdService.main.mock.calls[0][0] as Record<string, unknown>;
    expect(receivedPayload).not.toHaveProperty('applicationId');
  });

  it('returns the persisted code and applicationId unchanged', async () => {
    const persistedApp = {
      id: APP_ID,
      code: 'my-satellite',
      name: 'My Satellite',
      description: null,
      url: 'https://my-satellite.example.com',
      icon: null,
      color: null,
      sort: null,
      applicationId: OAUTH_APP_ID,
      isActive: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-06-12T00:00:00.000Z',
      deletedAt: null,
    };

    findByIdService.main.mockResolvedValue(persistedApp);

    const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

    const payload = {
      id: APP_ID,
      code: 'attacker-supplied-code', // must be stripped
      applicationId: ATTACKER_APP_ID, // must be stripped
      name: 'Updated Name',
    };

    const result = await handler.main(payload, undefined, handlerMeta);

    // Response returns the persisted record (code/applicationId from DB, not from payload)
    expect(result.code).toBe('my-satellite');
    expect(result.applicationId).toBe(OAUTH_APP_ID);
  });

  // ── Security (close-hub-accounts-query-oracle): a reference to `accounts` is an
  //    EXISTS oracle over IamAccount — rejected with a 403 before ANYTHING is read or written. ──
  it('(oracle-1) rejects an accounts reference in constraint with 403 and calls no service', async () => {
    const rejection = await handler
      .main(
        { id: APP_ID, name: 'Updated' },
        { where: { 'accounts.email': { eq: 'user@example.test' } } },
        { timezone: 'UTC' },
      )
      .catch((error: unknown) => error);

    expect(rejection).toBeInstanceOf(ForbiddenException);
    expect((rejection as ForbiddenException).getResponse()).toMatchObject({
      statusCode: 403,
      params: { path: 'accounts.email', aggregate: 'HubApp' },
    });
    expect(findByIdService.main).not.toHaveBeenCalled();
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('lets other mutable fields pass through Obj.diff and reach the update service', async () => {
    const persistedApp = {
      id: APP_ID,
      code: 'my-satellite',
      name: 'Old Name',
      description: null,
      url: 'https://my-satellite.example.com',
      icon: null,
      color: null,
      sort: null,
      applicationId: OAUTH_APP_ID,
      isActive: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: null,
      deletedAt: null,
    };

    findByIdService.main.mockResolvedValue(persistedApp);

    const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

    // No code or applicationId in this payload — only mutable fields
    const payload = {
      id: APP_ID,
      name: 'New Name',
      isActive: false,
      sort: 5,
    };

    await handler.main(payload, undefined, handlerMeta);

    const receivedPayload = updateByIdService.main.mock.calls[0][0] as Record<string, unknown>;
    expect(receivedPayload.id).toBe(APP_ID);
    expect(receivedPayload.name).toBe('New Name');
    expect(receivedPayload.isActive).toBe(false);
    expect(receivedPayload.sort).toBe(5);
  });
  // ── BR-HUB-APP-018: HubApp.isActive reaches the OAuth clients ───────────────────────────────
  describe('isActive propagation to the OAuth clients (BR-HUB-APP-018)', () => {
    const persistedApp = (isActive: boolean) => ({
      id: APP_ID,
      code: 'my-satellite',
      name: 'My Satellite',
      description: null,
      url: 'https://my-satellite.example.com',
      icon: null,
      color: null,
      sort: null,
      applicationId: OAUTH_APP_ID,
      isActive,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: null,
      deletedAt: null,
    });

    it('deactivating: updates the HubApp and flips the clients in ONE transaction', async () => {
      findByIdService.main.mockResolvedValue(persistedApp(true));

      await handler.main({ id: APP_ID, isActive: false }, undefined, { timezone: 'UTC' });

      expect(db.transaction).toHaveBeenCalledTimes(1);
      expect(provisioner.setActive).toHaveBeenCalledWith(
        OAUTH_APP_ID,
        false,
        expect.objectContaining({ transaction: TX }),
      );
      // the HubApp write joins the very same transaction handle
      const updateMeta = updateByIdService.main.mock.calls[0][2];
      expect(updateMeta.repositoryOptions.transaction).toBe(TX);
    });

    it('reactivating: propagates isActive=true', async () => {
      findByIdService.main.mockResolvedValue(persistedApp(false));

      await handler.main({ id: APP_ID, isActive: true }, undefined, { timezone: 'UTC' });

      expect(provisioner.setActive).toHaveBeenCalledWith(
        OAUTH_APP_ID,
        true,
        expect.objectContaining({ transaction: TX }),
      );
    });

    it('does NOT call setActive nor open a transaction when isActive is unchanged', async () => {
      findByIdService.main.mockResolvedValue(persistedApp(true));

      await handler.main({ id: APP_ID, name: 'Renamed', isActive: true }, undefined, {
        timezone: 'UTC',
      });

      expect(provisioner.setActive).not.toHaveBeenCalled();
      expect(db.transaction).not.toHaveBeenCalled();
      expect(updateByIdService.main).toHaveBeenCalledTimes(1);
    });

    it('does NOT call setActive when the payload does not carry isActive', async () => {
      findByIdService.main.mockResolvedValue(persistedApp(true));

      await handler.main({ id: APP_ID, name: 'Renamed' }, undefined, { timezone: 'UTC' });

      expect(provisioner.setActive).not.toHaveBeenCalled();
    });

    it('both writes run inside the transaction callback, and a setActive failure rejects that callback', async () => {
      findByIdService.main.mockResolvedValue(persistedApp(true));
      provisioner.setActive.mockRejectedValueOnce(new Error('o-auth write failed'));

      // Capture the callback's own promise: the rollback is driven by it rejecting.
      let callbackOutcome: Promise<unknown> | undefined;
      db.transaction.mockImplementationOnce(async (callback: (tx: unknown) => Promise<unknown>) => {
        callbackOutcome = callback(TX);
        return callbackOutcome;
      });

      await expect(
        handler.main({ id: APP_ID, isActive: false }, undefined, { timezone: 'UTC' }),
      ).rejects.toThrow('o-auth write failed');

      await expect(callbackOutcome).rejects.toThrow('o-auth write failed');
      // the HubApp write and the client flip share the very same tx handle
      expect(updateByIdService.main.mock.calls[0][2].repositoryOptions.transaction).toBe(TX);
      expect(provisioner.setActive.mock.calls[0][2].transaction).toBe(TX);
    });
  });
});
