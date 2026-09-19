/**
 * TDD spec for HubToggleFavoriteAppHandler.
 *
 * Tests are grouped by the two branches of the lazy upsert:
 *   A — No existing preference row → create with isFavorite: true (favorited)
 *   B — Existing preference row → flip isFavorite only; x/y are untouched (no sort field)
 *
 * Security invariant:
 *   The handler NEVER uses a caller-supplied accountId; it always uses currentAccount.id.
 *
 * Pattern: test the HANDLER directly (never the @Auth-decorated resolver/controller —
 *   Jest+@Auth ESM limitation, project memory).
 *
 * ESM cascade workaround: the hub/app module chain imports o-auth → core-back.
 * We mock the modules that trigger the cascade, following the pattern in hub-create-app.handler.spec.ts.
 */

// Block the ESM cascade before any imports
vi.mock('@api/graphql.js', () => ({}));
vi.mock('@app/hub/app/index.js', () => ({}));
vi.mock('@app/hub/app/domain/index.js', () => ({}));
vi.mock('@app/hub/app-account/index.js', () => ({
  HubFindAppAccountByIdService: class HubFindAppAccountByIdService {},
  HubCreateAppAccountService: class HubCreateAppAccountService {},
  HubUpdateAppAccountByIdService: class HubUpdateAppAccountByIdService {},
}));
vi.mock('@aurorajs.dev/core-back', () => ({
  ApplySchema: () => (_t: unknown, _k: unknown, d: unknown) => d,
  EmitEvent: () => (_t: unknown, _k: unknown, d: unknown) => d,
  HandlerMeta: class {},
  CurrentAccount: () => (_t: unknown, _k: unknown) => {},
}));

import {
  HubCreateAppAccountService,
  HubFindAppAccountByIdService,
  HubUpdateAppAccountByIdService,
} from '@app/hub/app-account/index.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import { HubToggleFavoriteAppHandler } from './hub-toggle-favorite-app.handler.js';

const ACCOUNT_ID = 'acc01111-0000-4000-8000-000000000001';
const APP_ID_A = 'a000aaaa-0000-4000-8000-000000000001';

/** Plain-object pivot row — no Sequelize model wrapping needed for unit tests */
function makePivotRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    appId: APP_ID_A,
    accountId: ACCOUNT_ID,
    isFavorite: false,
    x: null,
    y: null,
    ...overrides,
  };
}

describe('HubToggleFavoriteAppHandler', () => {
  let handler: HubToggleFavoriteAppHandler;

  const findByIdService = { main: vi.fn() };
  const createService = { main: vi.fn() };
  const updateService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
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

  // ── Branch B: row exists → flip isFavorite only; x/y are NOT touched ───────

  describe('B — existing preference row', () => {
    it('flips isFavorite from false to true WITHOUT deleting the row', async () => {
      const existing = makePivotRow({ isFavorite: false, x: 3, y: 1 });
      findByIdService.main
        .mockResolvedValueOnce(existing)
        .mockResolvedValueOnce(makePivotRow({ isFavorite: true, x: 3, y: 1 }));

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
      const existing = makePivotRow({ isFavorite: true, x: 2, y: 0 });
      findByIdService.main
        .mockResolvedValueOnce(existing)
        .mockResolvedValueOnce(makePivotRow({ isFavorite: false, x: 2, y: 0 }));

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

    it('does NOT write a sort field — sort no longer exists on the pivot', async () => {
      // sort was removed in the add-hub-launchpad-personalization change.
      // toggle-favorite only writes isFavorite; placement is handled by saveMyLaunchpadLayout.
      const existing = makePivotRow({ isFavorite: false, x: 1, y: 2 });
      findByIdService.main
        .mockResolvedValueOnce(existing)
        .mockResolvedValueOnce(makePivotRow({ isFavorite: true, x: 1, y: 2 }));

      const currentAccount = { id: ACCOUNT_ID };
      await handler.main({ appId: APP_ID_A }, currentAccount as any);

      const updatePayload = updateService.main.mock.calls[0][0];
      // sort must NOT be present — the column was removed
      expect(updatePayload).not.toHaveProperty('sort');
    });
  });
});
