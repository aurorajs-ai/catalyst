import { OAuthDrizzleAccessTokenRepository } from '@app/o-auth/access-token/index.js';
import type {
  AccessTokenState,
  IAccessTokenStateReader,
} from '@aurora/modules/authentication/domain/ports/index.js';
import { Injectable } from '@nestjs/common';

/**
 * Supplies the authentication guard with the persisted state of an access token. Deliberately
 * uncached: the guard reads it on every request, so a revocation applies to the next one.
 */
@Injectable()
export class OAuthAccessTokenStateReaderAdapter implements IAccessTokenStateReader {
  constructor(private readonly repository: OAuthDrizzleAccessTokenRepository) {}

  async findById(id: string): Promise<AccessTokenState | null> {
    const row = await this.repository.findById(id);
    if (!row) return null;

    return {
      accountId: row.accountId ?? null,
      isRevoked: row.isRevoked,
      expiresAt: row.expiresAt ? new Date(row.expiresAt).toISOString() : null,
    };
  }
}
