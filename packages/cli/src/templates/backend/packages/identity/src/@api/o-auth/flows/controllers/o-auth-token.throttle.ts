import { OAuthApplicationTokenEndpointAuthMethodEnum } from '@api/graphql.js';
import { OAuthFindApplicationService } from '@app/o-auth/application/index.js';
import { oAuthParseBasicAuth } from '@app/o-auth/shared/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { normalizeIp, ThrottlerGuard, type ThrottlerRequest } from '@nestjs/throttler';
import type { Request } from 'express';

const PUBLIC_LIMIT = Number(process.env.THROTTLE_OAUTH_TOKEN_LIMIT ?? 5);
const CONFIDENTIAL_LIMIT = Number(process.env.THROTTLE_OAUTH_CONFIDENTIAL_CLIENT_LIMIT ?? 120);
const TTL_MS = Number(process.env.THROTTLE_OAUTH_TOKEN_TTL_MS ?? 60_000);

/** Public budget of the token and revocation endpoints, per IP. */
export const OAUTH_TOKEN_THROTTLE = { default: { limit: PUBLIC_LIMIT, ttl: TTL_MS } };

/**
 * Gives a registered confidential application its own budget, per `client_id` and IP, because a
 * satellite backend renews the sessions of all its users from one address. The application is
 * looked up first: with a budget per presented name, each invented name would open a new one.
 * The guard runs before authentication, so failed attempts count too.
 */
@Injectable()
export class OAuthTokenThrottlerGuard extends ThrottlerGuard {
  @Inject(OAuthFindApplicationService)
  private readonly findApplication: OAuthFindApplicationService;

  protected async handleRequest(props: ThrottlerRequest): Promise<boolean> {
    const req = props.context.switchToHttp().getRequest<Request>();
    const { clientId } = oAuthParseBasicAuth(req.headers.authorization);
    if (!clientId || !(await this.isConfidential(clientId))) return super.handleRequest(props);

    return super.handleRequest({
      ...props,
      limit: CONFIDENTIAL_LIMIT,
      getTracker: async () => `${normalizeIp(req.ip ?? '')} ${clientId}`,
    });
  }

  /** A failed lookup counts as unknown: PostgreSQL refuses a name with a NUL byte. */
  private async isConfidential(clientId: string): Promise<boolean> {
    try {
      const application = await this.findApplication.main({ where: { code: { eq: clientId } } });
      return (
        application?.tokenEndpointAuthMethod ===
        OAuthApplicationTokenEndpointAuthMethodEnum.CLIENT_SECRET_BASIC
      );
    } catch {
      return false;
    }
  }
}
