import { IamAccount, IamMeMetaItemsInput } from '@api/graphql.js';
import { IamFindUserByIdService, IamUpdateUserByIdService } from '@app/iam/user/index.js';
import { ACCOUNT_CACHE_INVALIDATOR } from '@aurora/modules/authentication/domain/ports/index.js';
import { mapToAuthenticatedAccount } from '@bridges/iam/account/adapters/iam-account-loader.adapter.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamRemoveMeMetaItemsHandler } from './iam-remove-me-meta-items.handler.js';

const ACCOUNT_ID = 'a1111111-a111-4111-8111-111111111111';
const USER_ID = 'e1111111-e111-4111-8111-111111111111';
const OTHER_USER_ID = 'e2222222-e222-4222-8222-222222222222';

// Routed through the real mapper so the principal has the shape the guard places on the request.
const buildPrincipal = (user: Record<string, unknown> | null = { id: USER_ID, name: 'Ada' }) =>
  mapToAuthenticatedAccount({
    id: ACCOUNT_ID,
    username: 'ada',
    user,
  } as unknown as IamAccount) as unknown as IamAccount;

describe('IamRemoveMeMetaItemsHandler', () => {
  let handler: IamRemoveMeMetaItemsHandler;
  let findUserById: { main: Mock };
  let updateUserById: { main: Mock };
  let cacheInvalidator: { invalidate: Mock };

  beforeEach(async () => {
    findUserById = {
      main: vi.fn().mockResolvedValue({
        id: USER_ID,
        accountId: ACCOUNT_ID,
        meta: { theme: 'dark', tours: ['iam.account.list', 'iam.role.list'] },
      }),
    };
    updateUserById = { main: vi.fn().mockResolvedValue(undefined) };
    cacheInvalidator = { invalidate: vi.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamRemoveMeMetaItemsHandler,
        { provide: IamFindUserByIdService, useValue: findUserById },
        { provide: IamUpdateUserByIdService, useValue: updateUserById },
        { provide: ACCOUNT_CACHE_INVALIDATOR, useValue: cacheInvalidator },
      ],
    }).compile();

    handler = module.get(IamRemoveMeMetaItemsHandler);
  });

  const remove = (key: string, items: unknown, payloadExtras: Record<string, unknown> = {}) =>
    handler.main({ key, items, ...payloadExtras } as IamMeMetaItemsInput, buildPrincipal());

  it('removes the tour from meta.tours and keeps every other meta key', async () => {
    await expect(remove('tours', 'iam.account.list')).resolves.toEqual(['iam.role.list']);

    expect(updateUserById.main).toHaveBeenCalledTimes(1);
    expect(updateUserById.main.mock.calls[0][0]).toEqual({
      id: USER_ID,
      meta: { theme: 'dark', tours: ['iam.role.list'] },
    });
  });

  it('accepts a list of items', async () => {
    await expect(remove('tours', ['iam.account.list', 'iam.role.list'])).resolves.toEqual([]);

    expect(updateUserById.main.mock.calls[0][0].meta).toEqual({ theme: 'dark', tours: [] });
  });

  it('writes nothing when the item is not in the list', async () => {
    await expect(remove('tours', 'iam.tag.list')).resolves.toEqual([
      'iam.account.list',
      'iam.role.list',
    ]);

    expect(updateUserById.main).not.toHaveBeenCalled();
    expect(cacheInvalidator.invalidate).not.toHaveBeenCalled();
  });

  it('does not create the key when the user has no list under it', async () => {
    findUserById.main.mockResolvedValue({ id: USER_ID, meta: { theme: 'dark' } });

    await expect(remove('tours', 'iam.account.list')).resolves.toEqual([]);

    expect(updateUserById.main).not.toHaveBeenCalled();
  });

  it('does not create meta when the user has none', async () => {
    findUserById.main.mockResolvedValue({ id: USER_ID, meta: null });

    await expect(remove('tours', 'iam.account.list')).resolves.toEqual([]);

    expect(updateUserById.main).not.toHaveBeenCalled();
  });

  it('writes only id and meta: no other column reaches the update', async () => {
    await remove('tours', 'iam.account.list');

    expect(Object.keys(updateUserById.main.mock.calls[0][0]).sort()).toEqual(['id', 'meta']);
  });

  it("selects the user by the principal's user id, never by the payload", async () => {
    await remove('tours', 'iam.account.list', {
      id: OTHER_USER_ID,
      userId: OTHER_USER_ID,
      accountId: 'a2222222-a222-4222-8222-222222222222',
    });

    expect(findUserById.main.mock.calls[0][0]).toBe(USER_ID);
    expect(updateUserById.main.mock.calls[0][0].id).toBe(USER_ID);
  });

  it('ignores a meta carried by the payload', async () => {
    await remove('tours', 'iam.account.list', { meta: { managedBy: 'x', theme: 'hijacked' } });

    expect(updateUserById.main.mock.calls[0][0].meta).toEqual({
      theme: 'dark',
      tours: ['iam.role.list'],
    });
  });

  it('evicts the cached principal of the account after writing', async () => {
    await remove('tours', 'iam.account.list');

    expect(cacheInvalidator.invalidate).toHaveBeenCalledWith(ACCOUNT_ID);
  });

  it.each([['managedBy'], ['theme'], ['__proto__']])(
    'refuses the key %j outside the catalog before reading or writing',
    async (key) => {
      await expect(remove(key, 'x')).rejects.toBeInstanceOf(BadRequestException);

      expect(findUserById.main).not.toHaveBeenCalled();
      expect(updateUserById.main).not.toHaveBeenCalled();
    },
  );

  it('refuses a malformed item, even inside a list of valid ones: nothing is written', async () => {
    await expect(remove('tours', ['iam.account.list', 'Bad Tour'])).rejects.toBeInstanceOf(
      BadRequestException,
    );

    expect(findUserById.main).not.toHaveBeenCalled();
    expect(updateUserById.main).not.toHaveBeenCalled();
  });

  it('throws NotFound when the principal has no user', async () => {
    await expect(
      handler.main({ key: 'tours', items: 'iam.account.list' }, buildPrincipal(null)),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(updateUserById.main).not.toHaveBeenCalled();
  });
});
