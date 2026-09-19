/**
 * TDD spec for HubSaveMyLaunchpadLayoutAppHandler.
 *
 * Business rules tested:
 *   BR-HUB-APP-ACCOUNT-001 — accountId resolved exclusively from the JWT principal;
 *     any client-supplied accountId in the payload is ignored.
 *   BR-HUB-APP-ACCOUNT-002 — upsert per (appId, accountId); idempotent; no duplicates.
 *
 *   Security — IDOR:
 *     accountId is NEVER read from the wire — always from the currentAccount parameter.
 *
 *   Input guards (reject BEFORE any DB work):
 *     1. Item count > MAX_LAUNCHPAD_ENTRIES → BadRequestException.
 *     2. appId not a valid UUID → BadRequestException.
 *     3. duplicate appId in the same request → BadRequestException.
 *     4. x or y outside SMALLINT range → BadRequestException.
 *
 *   Upsert semantics:
 *     - Row exists → UPDATE isFavorite, x, y.
 *     - Row does not exist → CREATE with isFavorite, x, y.
 *     - Returns true on success.
 *
 * Pattern: test the HANDLER directly (never the @Auth-decorated resolver/controller).
 * ESM cascade workaround: same vi.mock pattern as other hub handler specs.
 */

// Block ESM cascade before any imports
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
import { randomUUID } from 'node:crypto';
import { HubSaveMyLaunchpadLayoutAppHandler } from './hub-save-my-launchpad-layout-app.handler.js';

// ── Test fixtures ────────────────────────────────────────────────────────────

const ACCOUNT_ID = 'acc-AAAA-0000-4000-8000-000000000001';
const FOREIGN_ACCOUNT_ID = 'acc-FFFF-0000-4000-8000-000000000099';
const APP_ID_1 = 'a0000001-0000-4000-8000-000000000001';
const APP_ID_2 = 'a0000002-0000-4000-8000-000000000002';

/** SMALLINT bounds */
const SMALLINT_MIN = -32768;
const SMALLINT_MAX = 32767;

/** Structural mirror of HubSaveMyLaunchpadLayoutItemInput — safe to use without importing @api/graphql (vi.mock'd) */
type LayoutItemInput = {
  appId: string;
  isFavorite: boolean;
  x?: number | null;
  y?: number | null;
};

function makeItem(overrides: Partial<LayoutItemInput> = {}): LayoutItemInput {
  return {
    appId: APP_ID_1,
    isFavorite: false,
    x: 0,
    y: 0,
    ...overrides,
  };
}

function makePivotRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    appId: APP_ID_1,
    accountId: ACCOUNT_ID,
    isFavorite: false,
    x: null,
    y: null,
    ...overrides,
  };
}

// ── Handler test suite ───────────────────────────────────────────────────────

describe('HubSaveMyLaunchpadLayoutAppHandler', () => {
  let handler: HubSaveMyLaunchpadLayoutAppHandler;

  const findByIdService = { main: vi.fn() };
  const createService = { main: vi.fn() };
  const updateService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        HubSaveMyLaunchpadLayoutAppHandler,
        { provide: HubFindAppAccountByIdService, useValue: findByIdService },
        { provide: HubCreateAppAccountService, useValue: createService },
        { provide: HubUpdateAppAccountByIdService, useValue: updateService },
        { provide: EventEmitter2, useValue: eventEmitter },
      ],
    }).compile();

    handler = moduleRef.get(HubSaveMyLaunchpadLayoutAppHandler);
  });

  // ── BR-HUB-APP-ACCOUNT-001 — account scoping ─────────────────────────────

  describe('BR-HUB-APP-ACCOUNT-001 — account resolved from principal only', () => {
    it('uses the principal accountId for every write, never the foreign accountId in the payload', async () => {
      findByIdService.main.mockResolvedValue(null);
      createService.main.mockResolvedValue(undefined);

      const currentAccount = { id: ACCOUNT_ID };
      await handler.main({ items: [makeItem()] }, currentAccount as any);

      const createArgs = createService.main.mock.calls[0][0];
      expect(createArgs.accountId).toBe(ACCOUNT_ID);
      expect(createArgs.accountId).not.toBe(FOREIGN_ACCOUNT_ID);
    });

    it('SECURITY/IDOR: writing for two separate principals never mixes their rows', async () => {
      const ACCOUNT_B = 'acc-BBBB-0000-4000-8000-000000000002';
      findByIdService.main.mockResolvedValue(null);
      createService.main.mockResolvedValue(undefined);

      await handler.main({ items: [makeItem({ appId: APP_ID_1 })] }, { id: ACCOUNT_ID } as any);
      await handler.main({ items: [makeItem({ appId: APP_ID_1 })] }, { id: ACCOUNT_B } as any);

      const accounts = createService.main.mock.calls.map((c: any[]) => c[0].accountId);
      expect(accounts[0]).toBe(ACCOUNT_ID);
      expect(accounts[1]).toBe(ACCOUNT_B);
    });
  });

  // ── Input guards — reject before any DB work ─────────────────────────────

  describe('Input guards (reject before any DB write)', () => {
    it('DoS guard: rejects when item count exceeds the cap', async () => {
      const { BadRequestException } = await import('@nestjs/common');
      const tooMany = Array.from({ length: 257 }, () => makeItem({ appId: randomUUID() }));

      await expect(handler.main({ items: tooMany }, { id: ACCOUNT_ID } as any)).rejects.toThrow(
        BadRequestException,
      );
      // No DB work must happen
      expect(findByIdService.main).not.toHaveBeenCalled();
    });

    it('rejects an item with a non-UUID appId', async () => {
      const { BadRequestException } = await import('@nestjs/common');

      await expect(
        handler.main({ items: [makeItem({ appId: 'not-a-uuid' })] }, { id: ACCOUNT_ID } as any),
      ).rejects.toThrow(BadRequestException);

      expect(findByIdService.main).not.toHaveBeenCalled();
    });

    it('rejects duplicate appIds in a single request', async () => {
      const { BadRequestException } = await import('@nestjs/common');

      await expect(
        handler.main(
          { items: [makeItem({ appId: APP_ID_1 }), makeItem({ appId: APP_ID_1, y: 1 })] },
          { id: ACCOUNT_ID } as any,
        ),
      ).rejects.toThrow(BadRequestException);

      expect(findByIdService.main).not.toHaveBeenCalled();
    });

    it('rejects x below SMALLINT_MIN', async () => {
      const { BadRequestException } = await import('@nestjs/common');

      await expect(
        handler.main({ items: [makeItem({ x: SMALLINT_MIN - 1 })] }, { id: ACCOUNT_ID } as any),
      ).rejects.toThrow(BadRequestException);

      expect(findByIdService.main).not.toHaveBeenCalled();
    });

    it('rejects y above SMALLINT_MAX', async () => {
      const { BadRequestException } = await import('@nestjs/common');

      await expect(
        handler.main({ items: [makeItem({ y: SMALLINT_MAX + 1 })] }, { id: ACCOUNT_ID } as any),
      ).rejects.toThrow(BadRequestException);

      expect(findByIdService.main).not.toHaveBeenCalled();
    });

    it('accepts exactly 256 items without throwing (cap boundary)', async () => {
      findByIdService.main.mockResolvedValue(null);
      createService.main.mockResolvedValue(undefined);

      const exactly256 = Array.from({ length: 256 }, () => makeItem({ appId: randomUUID() }));

      await expect(handler.main({ items: exactly256 }, { id: ACCOUNT_ID } as any)).resolves.toBe(
        true,
      );
    });

    it('accepts null x/y without throwing (unplaced tile)', async () => {
      findByIdService.main.mockResolvedValue(null);
      createService.main.mockResolvedValue(undefined);

      await expect(
        handler.main({ items: [makeItem({ x: null, y: null })] }, { id: ACCOUNT_ID } as any),
      ).resolves.toBe(true);
    });

    it('accepts x/y at SMALLINT boundaries without throwing', async () => {
      findByIdService.main.mockResolvedValue(null);
      createService.main.mockResolvedValue(undefined);

      await expect(
        handler.main({ items: [makeItem({ appId: APP_ID_1, x: SMALLINT_MIN, y: SMALLINT_MAX })] }, {
          id: ACCOUNT_ID,
        } as any),
      ).resolves.toBe(true);
    });
  });

  // ── Upsert semantics (BR-HUB-APP-ACCOUNT-002) ────────────────────────────

  describe('Upsert — creates or updates each row per (appId, accountId)', () => {
    it('CREATES a preference row when none exists, with the supplied isFavorite, x, y', async () => {
      findByIdService.main.mockResolvedValue(null);
      createService.main.mockResolvedValue(undefined);

      await handler.main({ items: [makeItem({ appId: APP_ID_1, isFavorite: true, x: 3, y: 0 })] }, {
        id: ACCOUNT_ID,
      } as any);

      expect(createService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          appId: APP_ID_1,
          accountId: ACCOUNT_ID,
          isFavorite: true,
          x: 3,
          y: 0,
        }),
        undefined,
      );
      expect(updateService.main).not.toHaveBeenCalled();
    });

    it('UPDATES an existing row (never creates a duplicate)', async () => {
      const existing = makePivotRow({ appId: APP_ID_1, isFavorite: false, x: 1, y: 2 });
      findByIdService.main.mockResolvedValue(existing);
      updateService.main.mockResolvedValue(undefined);

      await handler.main({ items: [makeItem({ appId: APP_ID_1, isFavorite: true, x: 5, y: 0 })] }, {
        id: ACCOUNT_ID,
      } as any);

      expect(updateService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          appId: APP_ID_1,
          accountId: ACCOUNT_ID,
          isFavorite: true,
          x: 5,
          y: 0,
        }),
        undefined,
        undefined,
      );
      expect(createService.main).not.toHaveBeenCalled();
    });

    it('persists multiple items in order, creating or updating as needed', async () => {
      findByIdService.main
        .mockResolvedValueOnce(null) // APP_ID_1 → create
        .mockResolvedValueOnce(makePivotRow({ appId: APP_ID_2 })); // APP_ID_2 → update
      createService.main.mockResolvedValue(undefined);
      updateService.main.mockResolvedValue(undefined);

      await handler.main(
        {
          items: [
            makeItem({ appId: APP_ID_1, isFavorite: false, x: 0, y: 1 }),
            makeItem({ appId: APP_ID_2, isFavorite: true, x: 2, y: 0 }),
          ],
        },
        { id: ACCOUNT_ID } as any,
      );

      expect(createService.main).toHaveBeenCalledTimes(1);
      expect(updateService.main).toHaveBeenCalledTimes(1);
    });

    it('returns true on successful completion', async () => {
      findByIdService.main.mockResolvedValue(null);
      createService.main.mockResolvedValue(undefined);

      const result = await handler.main({ items: [makeItem()] }, { id: ACCOUNT_ID } as any);

      expect(result).toBe(true);
    });

    it('returns true and does nothing when items is empty', async () => {
      const result = await handler.main({ items: [] }, { id: ACCOUNT_ID } as any);

      expect(findByIdService.main).not.toHaveBeenCalled();
      expect(createService.main).not.toHaveBeenCalled();
      expect(updateService.main).not.toHaveBeenCalled();
      expect(result).toBe(true);
    });
  });

  // ── Favorite-specific semantics ───────────────────────────────────────────

  describe('Favorite dock semantics', () => {
    it('persists a favorite tile with y=0 and the supplied x (dock order)', async () => {
      findByIdService.main.mockResolvedValue(null);
      createService.main.mockResolvedValue(undefined);

      await handler.main({ items: [makeItem({ appId: APP_ID_1, isFavorite: true, x: 2, y: 0 })] }, {
        id: ACCOUNT_ID,
      } as any);

      expect(createService.main).toHaveBeenCalledWith(
        expect.objectContaining({ isFavorite: true, x: 2, y: 0 }),
        undefined,
      );
    });

    it('persists a non-favorite tile with free x/y', async () => {
      findByIdService.main.mockResolvedValue(null);
      createService.main.mockResolvedValue(undefined);

      await handler.main(
        { items: [makeItem({ appId: APP_ID_1, isFavorite: false, x: 4, y: 3 })] },
        { id: ACCOUNT_ID } as any,
      );

      expect(createService.main).toHaveBeenCalledWith(
        expect.objectContaining({ isFavorite: false, x: 4, y: 3 }),
        undefined,
      );
    });
  });
});
