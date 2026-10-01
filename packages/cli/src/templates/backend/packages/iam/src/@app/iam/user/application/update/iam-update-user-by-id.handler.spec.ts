import { IamUpdateUserByIdInput } from '@api/graphql.js';
import { IamFindUserByIdService } from '@app/iam/user/application/find/iam-find-user-by-id.service.js';
import { IamUpdateUserByIdService } from '@app/iam/user/application/update/iam-update-user-by-id.service.js';
import { IAM_ACCOUNT_SESSION_REVOKER } from '@bridges/iam/account-session/index.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamUpdateUserByIdHandler } from './iam-update-user-by-id.handler.js';

const USER_ID = 'e1111111-e111-4111-8111-111111111111';
const ACCOUNT_ID = 'a1111111-a111-4111-8111-111111111111';

const buildPayload = (overrides: Partial<IamUpdateUserByIdInput> = {}): IamUpdateUserByIdInput => ({
  id: USER_ID,
  ...overrides,
});

describe('IamUpdateUserByIdHandler', () => {
  let handler: IamUpdateUserByIdHandler;
  let updateByIdService: { main: Mock };
  let findByIdService: { main: Mock };
  let sessionRevoker: { revokeAllForAccounts: Mock };

  beforeEach(async () => {
    updateByIdService = { main: vi.fn().mockResolvedValue(undefined) };
    findByIdService = {
      main: vi.fn().mockResolvedValue({ id: USER_ID, accountId: ACCOUNT_ID, name: 'Old' }),
    };
    sessionRevoker = { revokeAllForAccounts: vi.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamUpdateUserByIdHandler,
        { provide: EventEmitter2, useValue: { emit: vi.fn() } },
        { provide: IamUpdateUserByIdService, useValue: updateByIdService },
        { provide: IamFindUserByIdService, useValue: findByIdService },
        { provide: IAM_ACCOUNT_SESSION_REVOKER, useValue: sessionRevoker },
      ],
    }).compile();

    handler = module.get(IamUpdateUserByIdHandler);
  });

  it('revokes the sessions of the user account after a non-empty password is written', async () => {
    await handler.main(buildPayload({ password: 'NewPass1!' }));

    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
    expect(sessionRevoker.revokeAllForAccounts).toHaveBeenCalledTimes(1);
    expect(sessionRevoker.revokeAllForAccounts).toHaveBeenCalledWith([ACCOUNT_ID]);
    // Revoked AFTER the write, never before it.
    expect(updateByIdService.main.mock.invocationCallOrder[0]).toBeLessThan(
      sessionRevoker.revokeAllForAccounts.mock.invocationCallOrder[0],
    );
  });

  it('revokes nothing when the password is not part of the update', async () => {
    await handler.main(buildPayload({ name: 'New Name' }));

    expect(updateByIdService.main).toHaveBeenCalledTimes(1);
    expect(sessionRevoker.revokeAllForAccounts).not.toHaveBeenCalled();
  });

  it('revokes nothing when the user does not exist', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(handler.main(buildPayload({ password: 'NewPass1!' }))).rejects.toThrow();

    expect(sessionRevoker.revokeAllForAccounts).not.toHaveBeenCalled();
  });

  it('fails the request when the revocation fails (visible, never silent)', async () => {
    sessionRevoker.revokeAllForAccounts.mockRejectedValue(new Error('revocation down'));

    await expect(handler.main(buildPayload({ password: 'NewPass1!' }))).rejects.toThrow(
      'revocation down',
    );
  });
});
