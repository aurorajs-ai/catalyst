import { IamAccount } from '@api/graphql.js';
import { IamFindUserByIdService } from '@app/iam/user/index.js';
import { mapToAuthenticatedAccount } from '@bridges/iam/account/adapters/iam-account-loader.adapter.js';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamMeAvatarAccountHandler } from './iam-me-avatar-account.handler.js';

const ACCOUNT_ID = 'a1111111-a111-4111-8111-111111111111';
const USER_ID = 'e1111111-e111-4111-8111-111111111111';
const OTHER_USER_ID = 'e2222222-e222-4222-8222-222222222222';
const AVATAR = 'data:image/webp;base64,UklGRg==';

// Routed through the real mapper so the principal has the shape the guard places on the request.
const buildPrincipal = (user: Record<string, unknown> | null): IamAccount =>
  mapToAuthenticatedAccount({
    id: ACCOUNT_ID,
    username: 'ada',
    user,
  } as unknown as IamAccount) as unknown as IamAccount;

describe('IamMeAvatarAccountHandler', () => {
  let handler: IamMeAvatarAccountHandler;
  let findUserById: { main: Mock };

  beforeEach(async () => {
    findUserById = { main: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamMeAvatarAccountHandler,
        { provide: IamFindUserByIdService, useValue: findUserById },
      ],
    }).compile();

    handler = module.get(IamMeAvatarAccountHandler);
  });

  it("reads the user by the principal's user id and returns its avatar", async () => {
    findUserById.main.mockResolvedValue({ id: USER_ID, avatar: AVATAR });

    const result = await handler.main(buildPrincipal({ id: USER_ID, name: 'Ada' }));

    expect(findUserById.main).toHaveBeenCalledTimes(1);
    expect(findUserById.main.mock.calls[0][0]).toBe(USER_ID);
    expect(result).toBe(AVATAR);
  });

  it('never reads a user other than the principal one', async () => {
    findUserById.main.mockResolvedValue({ id: USER_ID, avatar: AVATAR });

    // Whatever else is passed in, only the principal's user id selects the row.
    await (handler.main as (...args: unknown[]) => Promise<unknown>)(
      buildPrincipal({ id: USER_ID, name: 'Ada' }),
      { where: { id: { eq: OTHER_USER_ID } } },
    );

    expect(findUserById.main.mock.calls.map((call) => call[0])).toEqual([USER_ID]);
  });

  it('returns null when the user has no avatar', async () => {
    findUserById.main.mockResolvedValue({ id: USER_ID, avatar: null });

    expect(await handler.main(buildPrincipal({ id: USER_ID, name: 'Ada' }))).toBeNull();
  });

  it('returns null when the user row is not found', async () => {
    findUserById.main.mockResolvedValue(null);

    expect(await handler.main(buildPrincipal({ id: USER_ID, name: 'Ada' }))).toBeNull();
  });

  it('returns null without reading anything when the account has no user', async () => {
    expect(await handler.main(buildPrincipal(null))).toBeNull();
    expect(findUserById.main).not.toHaveBeenCalled();
  });
});
