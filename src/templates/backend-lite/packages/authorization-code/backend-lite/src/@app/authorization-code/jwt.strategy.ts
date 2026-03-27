import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import axios from 'axios';
import type { Cache } from 'cache-manager';
import { Request } from 'express';
import { passportJwtSecret } from 'jwks-rsa';
import { ExtractJwt, Strategy } from 'passport-jwt';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  private readonly hubApiUrl: string;

  constructor(
    configService: ConfigService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {
    const hubApiUrl = configService.get<string>(
      'HUB_API_URL',
      'http://localhost:8080',
    );

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      passReqToCallback: true,
      secretOrKeyProvider: passportJwtSecret({
        jwksUri: `${hubApiUrl}/.well-known/jwks.json`,
        cache: true,
        cacheMaxAge: 600_000, // 10 min
        rateLimit: true,
        jwksRequestsPerMinute: 5,
      }),
      algorithms: ['RS256'],
      issuer: 'Aurora OAuth',
    });

    this.hubApiUrl = hubApiUrl;
  }

  /**
   * Called after token is verified. The returned object is attached to req.user.
   * Fetches the full account from the HUB and caches it by account id.
   */
  async validate(
    req: Request,
    payload: Record<string, unknown>,
  ): Promise<object> {
    const accountId = payload.aci as string;
    const cacheKey = `jwt-account:${accountId}`;

    // check cache first
    const cached = await this.cacheManager.get<object>(cacheKey);
    if (cached) return cached;

    // fetch full account from HUB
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

    if (response.data.errors) {
      throw new Error(
        response.data.errors[0]?.message || 'Failed to fetch user data.',
      );
    }

    const account = response.data.data.iamMeAccount;

    // cache for 5 minutes (300_000 ms)
    await this.cacheManager.set(cacheKey, account, 300_000);

    return account;
  }
}
