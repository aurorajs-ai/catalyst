/**
 * TDD spec for HubReorderAppsAppHandler.
 *
 * Business rules tested:
 *   1. Each appId in the list gets a pivot row with sort = its index in the list.
 *   2. Rows that do not exist are CREATED (lazy upsert).
 *   3. Rows that DO exist are UPDATED with the new sort.
 *   4. The accountId is ALWAYS currentAccount.id — the handler never writes a row
 *      keyed by a foreign accountId.
 *   5. Returns true when the operation completes.
 *
 * ESM cascade workaround: same jest.mock pattern as hub-create-app.handler.spec.ts.
 */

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

import {
  HubCreateAppAccountService,
  HubFindAppAccountByIdService,
  HubUpdateAppAccountByIdService,
} from '@app/hub/app-account';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { HubReorderAppsAppHandler } from './hub-reorder-apps-app.handler';

const ACCOUNT_ID = 'acc02222-0000-4000-8000-000000000002';
const APP_ID_1 = 'a0000001-0000-4000-8000-000000000001';
const APP_ID_2 = 'a0000002-0000-4000-8000-000000000002';
const APP_ID_3 = 'a0000003-0000-4000-8000-000000000003';

function makePivotRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    appId: APP_ID_1,
    accountId: ACCOUNT_ID,
    isFavorite: false,
    sort: null,
    ...overrides,
  };
}

describe('HubReorderAppsAppHandler', () => {
  let handler: HubReorderAppsAppHandler;

  const findByIdService = { main: jest.fn() };
  const createService = { main: jest.fn() };
  const updateService = { main: jest.fn() };
  const eventEmitter = { emit: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        HubReorderAppsAppHandler,
        { provide: HubFindAppAccountByIdService, useValue: findByIdService },
        { provide: HubCreateAppAccountService, useValue: createService },
        { provide: HubUpdateAppAccountByIdService, useValue: updateService },
        { provide: EventEmitter2, useValue: eventEmitter },
      ],
    }).compile();

    handler = moduleRef.get(HubReorderAppsAppHandler);
  });

  it('creates a pivot row with sort=index for an app that has no existing row', async () => {
    findByIdService.main.mockResolvedValue(null);
    createService.main.mockResolvedValue(undefined);

    const currentAccount = { id: ACCOUNT_ID };
    await handler.main({ appIds: [APP_ID_1, APP_ID_2] }, currentAccount as any);

    expect(createService.main).toHaveBeenCalledWith(
      expect.objectContaining({ appId: APP_ID_1, accountId: ACCOUNT_ID, sort: 0 }),
      undefined,
    );
    expect(createService.main).toHaveBeenCalledWith(
      expect.objectContaining({ appId: APP_ID_2, accountId: ACCOUNT_ID, sort: 1 }),
      undefined,
    );
  });

  it('updates the sort on an existing row instead of creating a duplicate', async () => {
    const existing = makePivotRow({ appId: APP_ID_1, sort: 5 });
    findByIdService.main.mockResolvedValueOnce(existing); // APP_ID_1 exists
    findByIdService.main.mockResolvedValue(null); // APP_ID_2 does not

    createService.main.mockResolvedValue(undefined);
    updateService.main.mockResolvedValue(undefined);

    const currentAccount = { id: ACCOUNT_ID };
    await handler.main({ appIds: [APP_ID_1, APP_ID_2] }, currentAccount as any);

    expect(updateService.main).toHaveBeenCalledWith(
      expect.objectContaining({ appId: APP_ID_1, accountId: ACCOUNT_ID, sort: 0 }),
      undefined,
      undefined,
    );
    expect(createService.main).toHaveBeenCalledWith(
      expect.objectContaining({ appId: APP_ID_2, accountId: ACCOUNT_ID, sort: 1 }),
      undefined,
    );
    const createCalls = createService.main.mock.calls.map((c: any[]) => c[0]);
    expect(createCalls.every((p: Record<string, unknown>) => p.appId !== APP_ID_1)).toBe(true);
  });

  it('assigns sort = index-in-list for each app (0-indexed)', async () => {
    findByIdService.main.mockResolvedValue(null);
    createService.main.mockResolvedValue(undefined);

    const currentAccount = { id: ACCOUNT_ID };
    await handler.main({ appIds: [APP_ID_1, APP_ID_2, APP_ID_3] }, currentAccount as any);

    const createCalls = createService.main.mock.calls.map((c: any[]) => c[0]);
    expect(createCalls.find((p: Record<string, unknown>) => p.appId === APP_ID_1)?.sort).toBe(0);
    expect(createCalls.find((p: Record<string, unknown>) => p.appId === APP_ID_2)?.sort).toBe(1);
    expect(createCalls.find((p: Record<string, unknown>) => p.appId === APP_ID_3)?.sort).toBe(2);
  });

  it('always uses currentAccount.id as accountId — never a foreign accountId', async () => {
    findByIdService.main.mockResolvedValue(null);
    createService.main.mockResolvedValue(undefined);

    const FOREIGN_ACCOUNT_ID = 'f0fe1660-0000-4000-8000-000000000099';
    const currentAccount = { id: ACCOUNT_ID };

    await handler.main({ appIds: [APP_ID_1] }, currentAccount as any);

    const createCalls = createService.main.mock.calls.map((c: any[]) => c[0]);
    expect(createCalls.every((p: Record<string, unknown>) => p.accountId === ACCOUNT_ID)).toBe(
      true,
    );
    expect(
      createCalls.every((p: Record<string, unknown>) => p.accountId !== FOREIGN_ACCOUNT_ID),
    ).toBe(true);
  });

  it('returns true on successful completion', async () => {
    findByIdService.main.mockResolvedValue(null);
    createService.main.mockResolvedValue(undefined);

    const currentAccount = { id: ACCOUNT_ID };
    const result = await handler.main({ appIds: [APP_ID_1] }, currentAccount as any);

    expect(result).toBe(true);
  });

  it('handles an empty appIds list without calling create or update', async () => {
    const currentAccount = { id: ACCOUNT_ID };
    await handler.main({ appIds: [] }, currentAccount as any);

    expect(createService.main).not.toHaveBeenCalled();
    expect(updateService.main).not.toHaveBeenCalled();
  });

  // ── FIX 5: input hardening ──────────────────────────────────────────────

  describe('FIX 5 — input hardening', () => {
    it('rejects arrays longer than 200 with BadRequestException', async () => {
      const { BadRequestException } = await import('@nestjs/common');
      const tooMany = Array.from({ length: 201 }, () => randomUUID());
      await expect(handler.main({ appIds: tooMany }, { id: ACCOUNT_ID } as any)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('rejects arrays with duplicate appIds with BadRequestException', async () => {
      const { BadRequestException } = await import('@nestjs/common');
      const duplicates = [APP_ID_1, APP_ID_1, APP_ID_2];
      await expect(handler.main({ appIds: duplicates }, { id: ACCOUNT_ID } as any)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('rejects arrays with non-UUID entries with BadRequestException', async () => {
      const { BadRequestException } = await import('@nestjs/common');
      const invalid = ['not-a-uuid', APP_ID_2];
      await expect(handler.main({ appIds: invalid }, { id: ACCOUNT_ID } as any)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('accepts a valid list of 200 entries without throwing', async () => {
      findByIdService.main.mockResolvedValue(null);
      createService.main.mockResolvedValue(undefined);

      const exactly200 = Array.from({ length: 200 }, () => randomUUID());
      await expect(handler.main({ appIds: exactly200 }, { id: ACCOUNT_ID } as any)).resolves.toBe(
        true,
      );
    });
  });
});
