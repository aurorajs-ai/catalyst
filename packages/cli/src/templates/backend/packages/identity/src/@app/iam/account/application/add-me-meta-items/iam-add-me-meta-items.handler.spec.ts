import { IamAccount, IamMeMetaItemsInput } from '@api/graphql.js';
import { IamFindUserByIdService, IamUpdateUserByIdService } from '@app/iam/user/index.js';
import { ACCOUNT_CACHE_INVALIDATOR } from '@aurora/modules/authentication/domain/ports/index.js';
import { mapToAuthenticatedAccount } from '@bridges/iam/account/adapters/iam-account-loader.adapter.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamAddMeMetaItemsHandler } from './iam-add-me-meta-items.handler.js';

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

describe('IamAddMeMetaItemsHandler', () => {
  let handler: IamAddMeMetaItemsHandler;
  let findUserById: { main: Mock };
  let updateUserById: { main: Mock };
  let cacheInvalidator: { invalidate: Mock };

  beforeEach(async () => {
    findUserById = {
      main: vi.fn().mockResolvedValue({ id: USER_ID, accountId: ACCOUNT_ID, meta: null }),
    };
    updateUserById = { main: vi.fn().mockResolvedValue(undefined) };
    cacheInvalidator = { invalidate: vi.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamAddMeMetaItemsHandler,
        { provide: IamFindUserByIdService, useValue: findUserById },
        { provide: IamUpdateUserByIdService, useValue: updateUserById },
        { provide: ACCOUNT_CACHE_INVALIDATOR, useValue: cacheInvalidator },
      ],
    }).compile();

    handler = module.get(IamAddMeMetaItemsHandler);
  });

  const add = (key: string, items: unknown, payloadExtras: Record<string, unknown> = {}) =>
    handler.main({ key, items, ...payloadExtras } as IamMeMetaItemsInput, buildPrincipal());

  it('adds a tour to meta.tours and keeps every other meta key', async () => {
    findUserById.main.mockResolvedValue({
      id: USER_ID,
      meta: { theme: 'dark', managedBy: 'hub' },
    });

    await expect(add('tours', 'iam.account.list')).resolves.toEqual(['iam.account.list']);

    expect(updateUserById.main).toHaveBeenCalledTimes(1);
    expect(updateUserById.main.mock.calls[0][0]).toEqual({
      id: USER_ID,
      meta: { theme: 'dark', managedBy: 'hub', tours: ['iam.account.list'] },
    });
  });

  it('accepts a list of items and appends the new ones after the stored ones', async () => {
    findUserById.main.mockResolvedValue({ id: USER_ID, meta: { tours: ['iam.role.list'] } });

    const result = await add('tours', ['iam.account.list', 'iam.role.list', 'iam.account.list']);

    expect(result).toEqual(['iam.role.list', 'iam.account.list']);

    expect(updateUserById.main.mock.calls[0][0].meta).toEqual({
      tours: ['iam.role.list', 'iam.account.list'],
    });
  });

  it('creates meta when the user has none', async () => {
    findUserById.main.mockResolvedValue({ id: USER_ID, meta: null });

    await add('tours', 'iam.account.list');

    expect(updateUserById.main.mock.calls[0][0]).toEqual({
      id: USER_ID,
      meta: { tours: ['iam.account.list'] },
    });
  });

  it('replaces a stored value under the key that is not a list', async () => {
    findUserById.main.mockResolvedValue({ id: USER_ID, meta: { tours: 'corrupt' } });

    await expect(add('tours', 'iam.account.list')).resolves.toEqual(['iam.account.list']);

    expect(updateUserById.main.mock.calls[0][0].meta).toEqual({ tours: ['iam.account.list'] });
  });

  it('writes nothing and evicts nothing when every item is already in the list', async () => {
    findUserById.main.mockResolvedValue({
      id: USER_ID,
      meta: { theme: 'dark', tours: ['iam.account.list'] },
    });

    // No write, but the answer is still the current list.
    await expect(add('tours', 'iam.account.list')).resolves.toEqual(['iam.account.list']);

    expect(updateUserById.main).not.toHaveBeenCalled();
    expect(cacheInvalidator.invalidate).not.toHaveBeenCalled();
  });

  it('writes only id and meta: no other column reaches the update', async () => {
    findUserById.main.mockResolvedValue({
      id: USER_ID,
      accountId: ACCOUNT_ID,
      name: 'Ada',
      mobile: '600',
      meta: { theme: 'dark' },
    });

    await add('tours', 'iam.account.list');

    expect(Object.keys(updateUserById.main.mock.calls[0][0]).sort()).toEqual(['id', 'meta']);
  });

  it("selects the user by the principal's user id, never by the payload", async () => {
    await add('tours', 'iam.account.list', {
      id: OTHER_USER_ID,
      userId: OTHER_USER_ID,
      accountId: 'a2222222-a222-4222-8222-222222222222',
    });

    expect(findUserById.main.mock.calls[0][0]).toBe(USER_ID);
    expect(updateUserById.main.mock.calls[0][0].id).toBe(USER_ID);
  });

  it('ignores a meta carried by the payload', async () => {
    findUserById.main.mockResolvedValue({ id: USER_ID, meta: { theme: 'dark' } });

    await add('tours', 'iam.account.list', { meta: { managedBy: 'x', tours: ['forged'] } });

    expect(updateUserById.main.mock.calls[0][0].meta).toEqual({
      theme: 'dark',
      tours: ['iam.account.list'],
    });
  });

  it('evicts the cached principal of the account after writing, because it carries user.meta', async () => {
    await add('tours', 'iam.account.list');

    expect(cacheInvalidator.invalidate).toHaveBeenCalledWith(ACCOUNT_ID);
  });

  it.each([['managedBy'], ['theme'], ['__proto__'], ['']])(
    'refuses the key %j outside the catalog before reading or writing',
    async (key) => {
      await expect(add(key, 'iam.account.list')).rejects.toBeInstanceOf(BadRequestException);

      expect(findUserById.main).not.toHaveBeenCalled();
      expect(updateUserById.main).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['one segment', 'tour'],
    ['five segments', 'a.b.c.d.e'],
    ['upper case', 'Iam.account.list'],
    ['empty segment', 'iam..list'],
    ['underscore', 'iam.account_list'],
    ['newline suffix', 'iam.account.list\n'],
    ['121 characters', `a.${'b'.repeat(119)}`],
    ['not a string', 7],
  ])('refuses a malformed tour (%s) before reading or writing', async (_label, item) => {
    await expect(add('tours', item)).rejects.toBeInstanceOf(BadRequestException);

    expect(findUserById.main).not.toHaveBeenCalled();
    expect(updateUserById.main).not.toHaveBeenCalled();
    expect(cacheInvalidator.invalidate).not.toHaveBeenCalled();
  });

  it('refuses the whole request when one tour of the list is invalid: nothing is written', async () => {
    await expect(add('tours', ['iam.account.list', 'Bad Tour'])).rejects.toBeInstanceOf(
      BadRequestException,
    );

    expect(updateUserById.main).not.toHaveBeenCalled();
  });

  it('accepts the longest allowed tour and a four-segment one', async () => {
    await add('tours', `a.${'b'.repeat(118)}`);
    await add('tours', 'a.b.c.d');

    expect(updateUserById.main).toHaveBeenCalledTimes(2);
  });

  it('throws NotFound when the principal has no user', async () => {
    await expect(
      handler.main({ key: 'tours', items: 'iam.account.list' }, buildPrincipal(null)),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(updateUserById.main).not.toHaveBeenCalled();
  });

  it('throws NotFound when the user row no longer exists', async () => {
    findUserById.main.mockResolvedValue(null);

    await expect(add('tours', 'iam.account.list')).rejects.toBeInstanceOf(NotFoundException);
    expect(updateUserById.main).not.toHaveBeenCalled();
  });
});
