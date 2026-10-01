/**
 * Unit tests for NullAccessTokenStateReaderAdapter.
 *
 * The scaffold has no `o_auth_access_token` table, so the default reader must fail closed:
 * every id is unknown, which makes the liveness check reject any bearer token.
 */

import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Test } from '@nestjs/testing';
import { createAnonymousAccount } from '../../../domain/anonymous-account.js';
import { InvalidTokenError } from '../../../domain/errors/index.js';
import { ACCESS_TOKEN_STATE_READER, ACCOUNT_LOADER } from '../../../domain/ports/index.js';
import { AccessTokenLivenessService } from '../access-token-liveness.service.js';
import { NullAccessTokenStateReaderAdapter } from './null-access-token-state-reader.adapter.js';

describe('NullAccessTokenStateReaderAdapter', () => {
  it('resolves to null for any token id', async () => {
    const adapter = new NullAccessTokenStateReaderAdapter();

    await expect(adapter.findById('any-id')).resolves.toBeNull();
    await expect(adapter.findById('')).resolves.toBeNull();
  });

  it('makes the liveness check reject every token (fails closed)', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        AccessTokenLivenessService,
        NullAccessTokenStateReaderAdapter,
        { provide: ACCESS_TOKEN_STATE_READER, useExisting: NullAccessTokenStateReaderAdapter },
        {
          provide: ACCOUNT_LOADER,
          useValue: { loadById: () => Promise.resolve(createAnonymousAccount()) },
        },
        { provide: CACHE_MANAGER, useValue: { get: () => undefined, set: () => undefined } },
      ],
    }).compile();

    const liveness = moduleRef.get(AccessTokenLivenessService);

    await expect(liveness.assertLive('jti', 'account')).rejects.toBeInstanceOf(InvalidTokenError);
  });
});
