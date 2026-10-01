import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import type { Cache } from 'cache-manager';
import type { Request } from 'express';
import { passportJwtSecret } from 'jwks-rsa';
import { ExtractJwt, type StrategyOptionsWithRequest } from 'passport-jwt';
import { InvalidTokenError } from '../../../domain/errors/index.js';
import type { AuthenticatedAccount, IAuthenticationStrategy } from '../../../domain/ports/index.js';
import { ACCESS_TOKEN_TYP, TOKEN_ISSUER } from '../../../domain/token-format.js';
import { readBearerTokenTyp } from '../bearer-token-header.js';
import { buildJwtTokenCacheKey } from '../cache-key.js';

const CACHE_TTL_MS = 300_000; // 5 min: also the bound within which a hub revocation reaches a satellite

@Injectable()
export class AuroraHubConsumerAdapter implements IAuthenticationStrategy {
  private readonly hubApiUrl: string;
  private readonly applicationCode: string | undefined;

  constructor(
    configService: ConfigService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {
    this.hubApiUrl = configService.get<string>('OAUTH_HUB_SERVER_URL', 'http://localhost:8080');
    this.applicationCode = configService.get<string>('OAUTH_APPLICATION_CODE');
  }

  getPassportOptions(): StrategyOptionsWithRequest {
    // passport-jwt skips the audience check when `audience` is unset, which would silently accept
    // every satellite's tokens: refuse to boot instead.
    if (!this.applicationCode) {
      throw new Error('OAUTH_APPLICATION_CODE is required when OAUTH_STRATEGY=aurora-hub');
    }

    return {
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      passReqToCallback: true,
      secretOrKeyProvider: passportJwtSecret({
        jwksUri: `${this.hubApiUrl}/.well-known/jwks.json`,
        cache: true,
        cacheMaxAge: 600_000, // 10 min
        rateLimit: true,
        jwksRequestsPerMinute: 5,
      }),
      algorithms: ['RS256'],
      issuer: TOKEN_ISSUER,
      audience: this.applicationCode,
    };
  }

  async validate(req: Request, payload: Record<string, unknown>): Promise<AuthenticatedAccount> {
    // Header read after passport verified the signature, so `typ` is authenticated.
    if (readBearerTokenTyp(req) !== ACCESS_TOKEN_TYP) {
      throw new InvalidTokenError('The token is not an access token.');
    }
    const tokenId = typeof payload.jti === 'string' ? payload.jti : null;
    if (typeof payload.sub !== 'string' || !tokenId) {
      throw new InvalidTokenError('The token lacks the sub or jti claim.');
    }

    const cacheKey = buildJwtTokenCacheKey(tokenId);

    const cached = await this.cacheManager.get<AuthenticatedAccount>(cacheKey);
    if (cached) return cached;

    const authorization = req.headers.authorization;
    const response = await axios.post(
      `${this.hubApiUrl}/graphql`,
      {
        query: `query iamMeAccount {
          iamMeAccount {
            id
            clientId
            email
            username
            isActive
            scopes
            dApplicationCodes
            dPermissions
            dTenants
            hasAddChildTenants
            meta
            roles {
              id
              name
              defaultRedirection
              hasHiddenVerticalNavigation
            }
            tenants {
              id
              name
            }
            user {
              id
              name
              surname
              langId
              meta
            }
            createdAt
            updatedAt
            deletedAt
          }
        }`,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: authorization,
        },
      },
    );

    // The hub's own guard runs the live row check on this call, so a GraphQL error here is the
    // hub refusing the token (revoked, expired, inactive account).
    if (response.data.errors) {
      throw new InvalidTokenError(response.data.errors[0]?.message || 'Failed to fetch user data.');
    }

    // F4 fix (security review, gate 12.2): the hub's `iamMeAccount` GraphQL query has no
    // `impersonatedBy` field (hub/satellite impersonation is explicitly out of scope for this
    // change — design.md Non-Goals: "Impersonation across the hub / authorization-code flow, or
    // from a satellite app"), so the raw response never carries it. Normalizing it to
    // `null` here — rather than leaving it `undefined` — matters downstream: the impersonation
    // flow's V2 veto reads `AuthenticatedAccount.impersonatedBy`, and an `undefined` value would
    // fail the `!== null` / truthiness check identically to a real actor claim, refusing every
    // impersonation request under hub mode with no way to tell the two apart.
    const account: AuthenticatedAccount = {
      ...response.data.data.iamMeAccount,
      impersonatedBy: null,
      // One entry per token, so the audience of THIS token is safe to keep on it.
      audience: typeof payload.aud === 'string' ? payload.aud : null,
    };

    await this.cacheManager.set(cacheKey, account, CACHE_TTL_MS);

    return account;
  }
}
