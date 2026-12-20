import { OAuthRevokeAccountSessionsService } from '@app/o-auth/flows/index.js';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { OAuthAccountSessionRevokerAdapter } from './o-auth-account-session-revoker.adapter.js';

describe('OAuthAccountSessionRevokerAdapter', () => {
  let adapter: OAuthAccountSessionRevokerAdapter;
  let revokeService: { main: Mock };

  beforeEach(async () => {
    revokeService = { main: vi.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OAuthAccountSessionRevokerAdapter,
        { provide: OAuthRevokeAccountSessionsService, useValue: revokeService },
      ],
    }).compile();

    adapter = module.get(OAuthAccountSessionRevokerAdapter);
  });

  it('hands the account ids and the caller transaction to the o-auth revocation service', async () => {
    const options = { transaction: {} };
    await adapter.revokeAllForAccounts(['account-1', 'account-2'], options);

    expect(revokeService.main).toHaveBeenCalledWith(['account-1', 'account-2'], options);
  });

  it('lets a revocation failure surface to the IAM caller', async () => {
    revokeService.main.mockRejectedValue(new Error('db down'));

    await expect(adapter.revokeAllForAccounts(['account-1'])).rejects.toThrow('db down');
  });
});
