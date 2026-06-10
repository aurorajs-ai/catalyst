/**
 * TDD spec for HubToggleFavoriteAppHandler.
 *
 * Tests are grouped by the two branches of the lazy upsert:
 *   A — No existing preference row → create with isFavorite: true (favorited)
 *   B — Existing preference row → flip isFavorite, keep sort, keep the row
 *
 * Security invariant:
 *   The handler NEVER uses a caller-supplied accountId; it always uses currentAccount.id.
 *
 * Pattern: test the HANDLER directly (never the @Auth-decorated resolver/controller —
 *   Jest+@Auth ESM limitation, project memory).
 *
 * ESM cascade workaround: the hub/app module chain imports o-auth → core-back → core-common (ESM).
 * We mock the modules that trigger the cascade, following the pattern in hub-create-app.handler.spec.ts.
 */

// Block the ESM cascade before any imports
jest.mock('@api/graphql', () => ({}));
jest.mock('@app/hub/app', () => ({}));
jest.mock('@app/hub/app/domain', () => ({}));
jest.mock('@app/hub/app-account', () => ({
  HubFindAppAccountByIdService: class HubFindAppAccountByIdService {},
  HubCreateAppAccountService: class HubCreateAppAccountService {},
  HubUpdateAppAccountByIdService: class HubUpdateAppAccountByIdService {},
}));
jest.mock('@aurorajs.dev/core-back', () => ({
  ApplySchema: () => (_t: unknown, _k: unknown, d: unknown) => d,
  EmitEvent: () => (_t: unknown, _k: unknown, d: unknown) => d,
  HandlerMeta: class {},
  CurrentAccount: () => (_t: unknown, _k: unknown) => {},
}));

import { Test, TestingModule } from '@nestjs/testing';
import {
  HubCreateAppAccountService,
  HubFindAppAccountByIdService,
  HubUpdateAppAccountByIdService,
} from '@app/hub/app-account';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { HubToggleFavoriteAppHandler } from './hub-toggle-favorite-app.handler';

const ACCOUNT_ID = 'acc01111-0000-4000-8000-000000000001';
const APP_ID_A   = 'a000aaaa-0000-4000-8000-000000000001';

/** Plain-object pivot row — no Sequelize model wrapping needed for unit tests */
function makePivotRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    appId: APP_ID_A,
    accountId: ACCOUNT_ID,
    isFavorite: false,
    sort: null,
    ...overrides,
  };
}

describe('HubToggleFavoriteAppHandler', () => {
  let handler: HubToggleFavoriteAppHandler;

  const findByIdService = { main: jest.fn() };
  const createService = { main: jest.fn() };
  const updateService = { main: jest.fn() };
  const eventEmitter = { emit: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        HubToggleFavoriteAppHandler,
        { provide: HubFindAppAccountByIdService, useValue: findByIdService },
        { provide: HubCreateAppAccountService, useValue: createService },
        { provide: HubUpdateAppAccountByIdService, useValue: updateService },
        { provide: EventEmitter2, useValue: eventEmitter },
      ],
    }).compile();

    handler = moduleRef.get(HubToggleFavoriteAppHandler);
  });

  // ── Branch A: no existing row → lazy upsert with isFavorite: true ──────────

  describe('A — no existing preference row', () => {
    it('creates the pivot row with isFavorite: true when no row exists', async () => {
      findByIdService.main
        .mockResolvedValueOnce(null) // first call: row check
        .mockResolvedValueOnce(makePivotRow({ isFavorite: true })); // second: re-read after create
      createService.main.mockResolvedValue(undefined);

      const currentAccount = { id: ACCOUNT_ID };
      await handler.main({ appId: APP_ID_A }, currentAccount as any);

      expect(createService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          appId: APP_ID_A,
          accountId: ACCOUNT_ID,
          isFavorite: true,
        }),
        undefined,
      );
      expect(updateService.main).not.toHaveBeenCalled();
    });

    it('returns isFavorite: true after creating the row', async () => {
      findByIdService.main
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(makePivotRow({ isFavorite: true }));
      createService.main.mockResolvedValue(undefined);

      const currentAccount = { id: ACCOUNT_ID };
      const result = await handler.main({ appId: APP_ID_A }, currentAccount as any);

      expect(result).toMatchObject({ appId: APP_ID_A, isFavorite: true });
    });

    it('uses currentAccount.id (not a client-supplied accountId) for the new row', async () => {
      findByIdService.main
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(makePivotRow({ isFavorite: true }));
      createService.main.mockResolvedValue(undefined);

      const currentAccount = { id: ACCOUNT_ID };
      await handler.main({ appId: APP_ID_A }, currentAccount as any);

      expect(createService.main).toHaveBeenCalledWith(
        expect.objectContaining({ accountId: ACCOUNT_ID }),
        undefined,
      );
    });
  });

  // ── Branch B: row exists → flip isFavorite, keep sort, keep the row ────────

  describe('B — existing preference row', () => {
    it('flips isFavorite from false to true WITHOUT deleting the row', async () => {
      const existing = makePivotRow({ isFavorite: false, sort: 3 });
      findByIdService.main
        .mockResolvedValueOnce(existing)
        .mockResolvedValueOnce(makePivotRow({ isFavorite: true, sort: 3 }));

      const currentAccount = { id: ACCOUNT_ID };
      await handler.main({ appId: APP_ID_A }, currentAccount as any);

      expect(updateService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          appId: APP_ID_A,
          accountId: ACCOUNT_ID,
          isFavorite: true,
        }),
        undefined,
        undefined,
      );
      expect(createService.main).not.toHaveBeenCalled();
    });

    it('flips isFavorite from true to false WITHOUT deleting the row', async () => {
      const existing = makePivotRow({ isFavorite: true, sort: 3 });
      findByIdService.main
        .mockResolvedValueOnce(existing)
        .mockResolvedValueOnce(makePivotRow({ isFavorite: false, sort: 3 }));

      const currentAccount = { id: ACCOUNT_ID };
      const result = await handler.main({ appId: APP_ID_A }, currentAccount as any);

      expect(updateService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          appId: APP_ID_A,
          accountId: ACCOUNT_ID,
          isFavorite: false,
        }),
        undefined,
        undefined,
      );
      expect(result).toMatchObject({ appId: APP_ID_A, isFavorite: false });
    });

    it('resets sort to null when flipping isFavorite (app enters the new group at the end)', async () => {
      // FIX 4: when toggle FLIPS the flag (either direction), sort must be set to null.
      // The app enters a new group — its previous sort position in the old group is irrelevant.
      const existing = makePivotRow({ isFavorite: true, sort: 5 });
      findByIdService.main
        .mockResolvedValueOnce(existing)
        .mockResolvedValueOnce(makePivotRow({ isFavorite: false, sort: null }));

      const currentAccount = { id: ACCOUNT_ID };
      await handler.main({ appId: APP_ID_A }, currentAccount as any);

      const updatePayload = updateService.main.mock.calls[0][0];
      // sort MUST be explicitly set to null (not just absent — the service needs it to write null)
      expect(updatePayload).toHaveProperty('sort', null);
    });

    it('resets sort to null when flipping from false to true', async () => {
      const existing = makePivotRow({ isFavorite: false, sort: 3 });
      findByIdService.main
        .mockResolvedValueOnce(existing)
        .mockResolvedValueOnce(makePivotRow({ isFavorite: true, sort: null }));

      const currentAccount = { id: ACCOUNT_ID };
      await handler.main({ appId: APP_ID_A }, currentAccount as any);

      const updatePayload = updateService.main.mock.calls[0][0];
      expect(updatePayload).toHaveProperty('sort', null);
    });
  });
});
