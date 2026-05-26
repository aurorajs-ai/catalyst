import { OAuthCreateAccessTokenService } from '@app/o-auth/access-token/application/create/o-auth-create-access-token.service';
import { OAuthFindClientByIdService } from '@app/o-auth/client';
import { OAuthCreateCredentialService } from '@app/o-auth/credential/application/create/o-auth-create-credential.service';
import { OAuthCreateRefreshTokenService } from '@app/o-auth/refresh-token/application/create/o-auth-create-refresh-token.service';
import {
  ACCOUNT_LOADER,
  CREDENTIAL_VERIFIER,
  type IAccountLoader,
  type ICredentialVerifier,
  type IJwtSigner,
  JWT_SIGNER,
} from '@aurora/modules/authentication/domain/ports';
import { Inject, Injectable } from '@nestjs/common';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import { InvalidClientError, InvalidGrantError } from '../../../domain/errors';
import type {
  OAuthCreateTokenPasswordInput,
  OAuthCreateTokenResponse,
} from '../../../domain/flows.types';

@Injectable()
export class OAuthCreateTokenPasswordService {
  constructor(
    @Inject(CREDENTIAL_VERIFIER)
    private readonly credentialVerifier: ICredentialVerifier,
    @Inject(JWT_SIGNER)
    private readonly jwtSigner: IJwtSigner,
    @Inject(ACCOUNT_LOADER)
    private readonly accountLoader: IAccountLoader,
    private readonly findClient: OAuthFindClientByIdService,
    private readonly createAccessToken: OAuthCreateAccessTokenService,
    private readonly createRefreshToken: OAuthCreateRefreshTokenService,
    private readonly createCredential: OAuthCreateCredentialService,
  ) {}

  async main(payload: OAuthCreateTokenPasswordInput): Promise<OAuthCreateTokenResponse> {
    // 1. Authenticate the client (Basic auth). Resolves NULL → invalid_client.
    const client = await this.tryFindClient(payload.clientId);
    if (!client || !safeStringCompare(client.secret, payload.clientSecret)) {
      throw new InvalidClientError();
    }

    // 2. Verify resource-owner credentials. All failure modes (user-not-found,
    // password-mismatch, inactive-account) collapse to a single `null` to prevent
    // enumeration attacks (RFC 6819 §5.3.4).
    const verified = await this.credentialVerifier.verify(payload.username, payload.password);
    if (!verified) throw new InvalidGrantError();

    // 3. Confirm the account is still loadable. Catches edge cases where the user exists
    // but the account was deleted between verify() and load().
    const account = await this.accountLoader.loadById(verified.accountId);
    if (!account) throw new InvalidGrantError();

    // 4. Sign the access JWT + opaque refresh token.
    const access = await this.jwtSigner.signAccess({ aci: account.id });
    const refresh = await this.jwtSigner.signRefresh();

    // 5. Persist all three rows. Best-effort sequential — no transaction. If a later
    // step fails, the retention job (Group 11) will purge the orphans by TTL.
    const accessTokenId = randomUUID();
    const refreshTokenId = randomUUID();

    await this.createAccessToken.main({
      id: accessTokenId,
      clientId: client.id,
      accountId: account.id,
      token: access.token,
      name: null,
      isRevoked: false,
      expiresAt: access.expiresAt,
    });

    await this.createRefreshToken.main({
      id: refreshTokenId,
      accessTokenId,
      token: refresh.token,
      isRevoked: false,
      expiresAt: refresh.expiresAt,
    });

    await this.createCredential.main({
      id: randomUUID(),
      grantType: 'PASSWORD',
      accountId: account.id,
      accessTokenId,
      refreshTokenId,
      ipAddress: payload.ipAddress,
      userAgent: truncate(payload.userAgent, 255),
    });

    return {
      access_token: access.token,
      token_type: 'Bearer',
      expires_in: secondsUntil(access.expiresAt),
      refresh_token: refresh.token,
    };
  }

  /**
   * Wraps findClient so a NotFoundException (thrown by the underlying handler when no
   * client exists) is translated to `null`. Keeps the handler's flow expressing the
   * RFC 6749 semantics (`invalid_client` for any failure path).
   */
  private async tryFindClient(clientId: string): Promise<{ id: string; secret: string } | null> {
    try {
      const client = (await this.findClient.main(clientId)) as unknown as
        | { id: string; secret: string }
        | null
        | undefined;
      return client ?? null;
    } catch {
      return null;
    }
  }
}

function safeStringCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function truncate(value: string | null, max: number): string | null {
  if (value === null) return null;
  return value.length > max ? value.slice(0, max) : value;
}

function secondsUntil(date: Date): number {
  return Math.max(0, Math.floor((date.getTime() - Date.now()) / 1000));
}
