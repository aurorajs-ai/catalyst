import {
  type OAuthCreateTokenInput as OAuthCreateTokenGraphQLInput,
  OAuthCredentialGrantTypeEnum,
  type OAuthTokens,
} from '@api/graphql';
import { OAuthCreateTokenHandler } from '@app/o-auth/flows/application/create-token/o-auth-create-token.handler';
import type {
  OAuthCreateTokenInput,
  OAuthCreateTokenResponse,
} from '@app/o-auth/flows/domain/flows.types';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Args, Context, Mutation, Resolver } from '@nestjs/graphql';
import type { Request } from 'express';

/**
 * GraphQL twin of `POST /api/o-auth/token` (mutation: `oAuthCreateToken`). Pure
 * transport layer:
 *   - Resolves the server-known default client (env vars).
 *   - Extracts request metadata (ipAddress, userAgent).
 *   - Normalizes the GraphQL enum `OAuthCredentialGrantTypeEnum` to the canonical
 *     `OAuthCreateTokenInput.grantType` discriminator (domain type).
 *   - Maps `OAuthCreateTokenResponse` (snake_case per RFC 6749 §5.1) to the GraphQL
 *     `OAuthTokens` shape (camelCase).
 *
 * ALL business logic — client authentication, grant-field validation, dispatch —
 * lives in `OAuthCreateTokenHandler`. The resolver passes empty/undefined fields and
 * lets the handler raise the RFC 6749 §5.2 errors.
 *
 * The Aurora frontend uses this mutation; SPAs cannot safely hold a client secret,
 * hence the env-driven default client. External integrators MUST use REST with HTTP
 * Basic auth instead.
 */
@Injectable()
@Resolver()
export class OAuthCreateTokenResolver {
  private readonly logger = new Logger(OAuthCreateTokenResolver.name);

  constructor(
    private readonly handler: OAuthCreateTokenHandler,
    private readonly configService: ConfigService,
  ) {
    // Soft boot check: WARN if the GraphQL OAuth env vars are missing, but do NOT
    // block the process. Only the `oAuthCreateToken` mutation itself will fail (via
    // the handler's InvalidClientError) when invoked while unconfigured.
    const id = this.configService.get<string>('OAUTH_DEFAULT_GRAPHQL_CLIENT_ID');
    const secret = this.configService.get<string>('OAUTH_DEFAULT_GRAPHQL_CLIENT_SECRET');
    if (!id || !secret) {
      this.logger.warn(
        'OAUTH_DEFAULT_GRAPHQL_CLIENT_ID and/or OAUTH_DEFAULT_GRAPHQL_CLIENT_SECRET are not set. The GraphQL `oAuthCreateToken` mutation will fail until both are configured. The REST `POST /api/o-auth/token` endpoint is unaffected.',
      );
    }
  }

  @Mutation('oAuthCreateToken')
  async oAuthCreateToken(
    @Args('payload') payload: OAuthCreateTokenGraphQLInput,
    @Context() context: { req: Request },
  ): Promise<OAuthTokens> {
    const input: OAuthCreateTokenInput = {
      grantType: normalizeGrantType(payload.grantType),
      rawGrantType: String(payload.grantType),
      clientId: this.configService.get<string>('OAUTH_DEFAULT_GRAPHQL_CLIENT_ID') ?? '',
      clientSecret: this.configService.get<string>('OAUTH_DEFAULT_GRAPHQL_CLIENT_SECRET') ?? '',
      username: payload.username?.trim() || undefined,
      password: payload.password ?? undefined,
      refreshToken: payload.refreshToken?.trim() || undefined,
      ipAddress: extractIp(context.req),
      userAgent: extractUserAgent(context.req),
    };

    const response = await this.handler.main(input);
    return mapToOAuthTokens(response);
  }
}

function extractIp(req: Request | undefined): string | null {
  return req?.ip ?? null;
}

function extractUserAgent(req: Request | undefined): string | null {
  const header = req?.headers?.['user-agent'];
  if (typeof header === 'string') return header;
  return null;
}

/**
 * GraphQL enum `OAuthCredentialGrantTypeEnum` → canonical `OAuthCreateTokenInput.grantType`.
 * Pure transport mapping; the supported set is the handler's concern.
 */
function normalizeGrantType(raw: unknown): OAuthCreateTokenInput['grantType'] {
  if (raw === OAuthCredentialGrantTypeEnum.PASSWORD) return 'PASSWORD';
  if (raw === OAuthCredentialGrantTypeEnum.REFRESH_TOKEN) return 'REFRESH_TOKEN';
  return 'UNSUPPORTED';
}

function mapToOAuthTokens(response: OAuthCreateTokenResponse): OAuthTokens {
  return {
    accessToken: response.access_token,
    refreshToken: response.refresh_token,
    tokenType: response.token_type,
    expiresIn: response.expires_in,
  };
}
