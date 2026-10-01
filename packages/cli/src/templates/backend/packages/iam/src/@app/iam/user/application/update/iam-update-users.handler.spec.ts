import { IamUpdateUsersInput } from '@api/graphql.js';
import { IamGetUsersService } from '@app/iam/user/application/get/iam-get-users.service.js';
import { IamUpdateUsersService } from '@app/iam/user/application/update/iam-update-users.service.js';
import { QueryStatement } from '@aurorajs.dev/core-back';
import { IAM_ACCOUNT_SESSION_REVOKER } from '@bridges/iam/account-session/index.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamUpdateUsersHandler } from './iam-update-users.handler.js';

const buildPayload = (overrides: Partial<IamUpdateUsersInput> = {}): IamUpdateUsersInput => ({
  ...overrides,
});

describe('IamUpdateUsersHandler', () => {
  let handler: IamUpdateUsersHandler;
  let updateService: { main: Mock };
  let getService: { main: Mock };
  let sessionRevoker: { revokeAllForAccounts: Mock };
  const where: QueryStatement['where'] = { id: { in: ['u1', 'u2'] } };

  beforeEach(async () => {
    updateService = { main: vi.fn().mockResolvedValue(undefined) };
    getService = { main: vi.fn().mockResolvedValue([]) };
    sessionRevoker = { revokeAllForAccounts: vi.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamUpdateUsersHandler,
        { provide: EventEmitter2, useValue: { emit: vi.fn() } },
        { provide: IamUpdateUsersService, useValue: updateService },
        { provide: IamGetUsersService, useValue: getService },
        { provide: IAM_ACCOUNT_SESSION_REVOKER, useValue: sessionRevoker },
      ],
    }).compile();

    handler = module.get(IamUpdateUsersHandler);
  });

  it('revokes the sessions of every matched user account after a non-empty password is written', async () => {
    // 1st read resolves the matched users BEFORE the write; the 2nd is the final response read.
    getService.main
      .mockResolvedValueOnce([
        { id: 'u1', accountId: 'acc-1' },
        { id: 'u2', accountId: 'acc-2' },
      ])
      .mockResolvedValueOnce([]);

    await handler.main(buildPayload({ password: 'NewPass1!' }), { where });

    expect(sessionRevoker.revokeAllForAccounts).toHaveBeenCalledTimes(1);
    expect(sessionRevoker.revokeAllForAccounts).toHaveBeenCalledWith(['acc-1', 'acc-2']);
    expect(getService.main.mock.invocationCallOrder[0]).toBeLessThan(
      updateService.main.mock.invocationCallOrder[0],
    );
    expect(updateService.main.mock.invocationCallOrder[0]).toBeLessThan(
      sessionRevoker.revokeAllForAccounts.mock.invocationCallOrder[0],
    );
  });

  it('resolves the matched users with the same where, ignoring pagination the UPDATE never applies', async () => {
    getService.main.mockResolvedValueOnce([{ id: 'u1', accountId: 'acc-1' }]);

    await handler.main(
      buildPayload({ password: 'NewPass1!' }),
      { where, limit: 1, offset: 5 },
      { where: { name: { eq: 'n' } }, limit: 0, offset: 9 },
    );

    expect(getService.main.mock.calls[0]).toEqual([
      { where },
      { where: { name: { eq: 'n' } } },
      undefined,
    ]);
  });

  it('revokes nothing and reads no users up front when the password is not part of the update', async () => {
    await handler.main(buildPayload({ name: 'New Name' }), { where });

    expect(sessionRevoker.revokeAllForAccounts).not.toHaveBeenCalled();
    // Only the final response read happened.
    expect(getService.main).toHaveBeenCalledTimes(1);
  });

  it('revokes nothing when no user matches', async () => {
    await handler.main(buildPayload({ password: 'NewPass1!' }), { where });

    expect(sessionRevoker.revokeAllForAccounts).not.toHaveBeenCalled();
  });

  it('fails the request when the revocation fails (visible, never silent)', async () => {
    getService.main.mockResolvedValue([{ id: 'u1', accountId: 'acc-1' }]);
    sessionRevoker.revokeAllForAccounts.mockRejectedValue(new Error('revocation down'));

    await expect(handler.main(buildPayload({ password: 'NewPass1!' }), { where })).rejects.toThrow(
      'revocation down',
    );
  });
});
