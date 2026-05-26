import { OAuthSequelizeAccessTokenRepository } from '@app/o-auth/access-token';
import { OAuthCreateAccessTokenService } from '@app/o-auth/access-token/application/create/o-auth-create-access-token.service';
import { OAuthFindClientByIdService } from '@app/o-auth/client';
import { OAuthCreateCredentialService } from '@app/o-auth/credential/application/create/o-auth-create-credential.service';
import { OAuthSequelizeRefreshTokenRepository } from '@app/o-auth/refresh-token';
import { OAuthCreateRefreshTokenService } from '@app/o-auth/refresh-token/application/create/o-auth-create-refresh-token.service';
import {
  ACCOUNT_LOADER,
  type IAccountLoader,
  type IJwtSigner,
  JWT_SIGNER,
} from '@aurora/modules/authentication/domain/ports';
import { Inject, Injectable } from '@nestjs/common';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import { InvalidClientError, InvalidGrantError } from '../../../domain/errors';
import type {
  OAuthCreateTokenRefreshInput,
  OAuthCreateTokenResponse,
} from '../../../domain/flows.types';

@Injectable()
export class OAuthCreateTokenRefreshService {
  constructor(
    @Inject(JWT_SIGNER)
    private readonly jwtSigner: IJwtSigner,
    @Inject(ACCOUNT_LOADER)
    private readonly accountLoader: IAccountLoader,
    private readonly findClient: OAuthFindClientByIdService,
    private readonly refreshTokenRepo: OAuthSequelizeRefreshTokenRepository,
    private readonly accessTokenRepo: OAuthSequelizeAccessTokenRepository,
    private readonly createAccessToken: OAuthCreateAccessTokenService,
    private readonly createRefreshToken: OAuthCreateRefreshTokenService,
    private readonly createCredential: OAuthCreateCredentialService,
  ) {}

  async main(payload: OAuthCreateTokenRefreshInput): Promise<OAuthCreateTokenResponse> {
    // 1. Authenticate the client (Basic auth).
    const client = await this.tryFindClient(payload.clientId);
    if (!client || !safeStringCompare(client.secret, payload.clientSecret)) {
      throw new InvalidClientError();
    }

    // 2. Look up the refresh token by its `token` value. All failure modes (unknown,
    // expired, revoked) collapse to a single `invalid_grant`.
    const refreshRow = await this.findRefreshToken(payload.refreshToken);
    if (!refreshRow) throw new InvalidGrantError();
    if (refreshRow.isRevoked) throw new InvalidGrantError();
    if (refreshRow.expiresAt && refreshRow.expiresAt.getTime() < Date.now()) {
      throw new InvalidGrantError();
    }

    // 3. Verify the linked access token row exists and find the accountId.
    const accessRow = await this.accessTokenRepo.repository.findByPk(refreshRow.accessTokenId);
    if (!accessRow) throw new InvalidGrantError();
    const accountId = accessRow.accountId;

    // 4. Confirm the account is still loadable.
    const account = await this.accountLoader.loadById(accountId);
    if (!account) throw new InvalidGrantError();

    // 5. Single-use rotation (RFC 6819 §5.2.2.3): mark BOTH old tokens as revoked
    // BEFORE issuing new ones. If the new-issue step fails after revocation, the user
    // is left without a session — better than leaving an old token valid alongside.
    await this.refreshTokenRepo.repository.update(
      { isRevoked: true },
      { where: { id: refreshRow.id } },
    );
    await this.accessTokenRepo.repository.update(
      { isRevoked: true },
      { where: { id: accessRow.id } },
    );

    // 6. Issue new access + refresh.
    const newAccess = await this.jwtSigner.signAccess({ aci: account.id });
    const newRefresh = await this.jwtSigner.signRefresh();

    const newAccessTokenId = randomUUID();
    const newRefreshTokenId = randomUUID();

    await this.createAccessToken.main({
      id: newAccessTokenId,
      clientId: client.id,
      accountId: account.id,
      token: newAccess.token,
      name: null,
      isRevoked: false,
      expiresAt: newAccess.expiresAt,
    });

    await this.createRefreshToken.main({
      id: newRefreshTokenId,
      accessTokenId: newAccessTokenId,
      token: newRefresh.token,
      isRevoked: false,
      expiresAt: newRefresh.expiresAt,
    });

    await this.createCredential.main({
      id: randomUUID(),
      grantType: 'REFRESH_TOKEN',
      accountId: account.id,
      accessTokenId: newAccessTokenId,
      refreshTokenId: newRefreshTokenId,
      ipAddress: payload.ipAddress,
      userAgent: truncate(payload.userAgent, 255),
    });

    return {
      access_token: newAccess.token,
      token_type: 'Bearer',
      expires_in: secondsUntil(newAccess.expiresAt),
      refresh_token: newRefresh.token,
    };
  }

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

  /** Find a refresh token row by its plaintext token value. Returns null when not found. */
  private async findRefreshToken(token: string): Promise<RefreshTokenRow | null> {
    const row = (await this.refreshTokenRepo.repository.findOne({
      where: { token },
    })) as unknown as RefreshTokenRow | null;
    return row;
  }
}

interface RefreshTokenRow {
  id: string;
  accessTokenId: string;
  isRevoked: boolean;
  expiresAt: Date | null;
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
