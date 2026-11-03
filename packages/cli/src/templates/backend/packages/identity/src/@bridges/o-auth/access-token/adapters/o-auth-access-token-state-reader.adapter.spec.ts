import { OAuthDrizzleAccessTokenRepository } from '@app/o-auth/access-token/index.js';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { OAuthAccessTokenStateReaderAdapter } from './o-auth-access-token-state-reader.adapter.js';

const TOKEN_ID = 'tok-1111-1111-1111-111111111111';
const ACCOUNT_ID = 'acc-2222-2222-2222-222222222222';

describe('OAuthAccessTokenStateReaderAdapter', () => {
  let adapter: OAuthAccessTokenStateReaderAdapter;
  let repository: { findById: Mock };

  beforeEach(async () => {
    repository = { findById: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OAuthAccessTokenStateReaderAdapter,
        { provide: OAuthDrizzleAccessTokenRepository, useValue: repository },
      ],
    }).compile();

    adapter = module.get(OAuthAccessTokenStateReaderAdapter);
  });

  it('maps the row to { accountId, isRevoked, expiresAt } and drops everything else', async () => {
    repository.findById.mockResolvedValue({
      id: TOKEN_ID,
      rowId: 7,
      clientId: 'client-1',
      accountId: ACCOUNT_ID,
      isRevoked: true,
      expiresAt: '2026-10-01T10:00:00.000Z',
    });

    await expect(adapter.findById(TOKEN_ID)).resolves.toEqual({
      accountId: ACCOUNT_ID,
      isRevoked: true,
      expiresAt: '2026-10-01T10:00:00.000Z',
    });
    expect(repository.findById).toHaveBeenCalledWith(TOKEN_ID);
  });

  it('normalizes the database timestamp to an ISO string', async () => {
    repository.findById.mockResolvedValue({
      id: TOKEN_ID,
      accountId: ACCOUNT_ID,
      isRevoked: false,
      expiresAt: '2026-10-01 10:00:00+00',
    });

    const state = await adapter.findById(TOKEN_ID);

    expect(state?.expiresAt).toBe('2026-10-01T10:00:00.000Z');
  });

  it('keeps a null account and a null expiry as null', async () => {
    repository.findById.mockResolvedValue({
      id: TOKEN_ID,
      accountId: null,
      isRevoked: false,
      expiresAt: null,
    });

    await expect(adapter.findById(TOKEN_ID)).resolves.toEqual({
      accountId: null,
      isRevoked: false,
      expiresAt: null,
    });
  });

  it('returns null when the row does not exist', async () => {
    repository.findById.mockResolvedValue(null);

    await expect(adapter.findById(TOKEN_ID)).resolves.toBeNull();
  });

  it('reads the repository on every call (no caching)', async () => {
    repository.findById.mockResolvedValue({
      id: TOKEN_ID,
      accountId: ACCOUNT_ID,
      isRevoked: false,
      expiresAt: '2026-10-01T10:00:00.000Z',
    });

    await adapter.findById(TOKEN_ID);
    repository.findById.mockResolvedValue({
      id: TOKEN_ID,
      accountId: ACCOUNT_ID,
      isRevoked: true,
      expiresAt: '2026-10-01T10:00:00.000Z',
    });
    const second = await adapter.findById(TOKEN_ID);

    expect(repository.findById).toHaveBeenCalledTimes(2);
    expect(second?.isRevoked).toBe(true);
  });
});
