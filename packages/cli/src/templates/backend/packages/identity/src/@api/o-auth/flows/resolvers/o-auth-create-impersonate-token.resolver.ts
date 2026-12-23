import {
  type OAuthCreateImpersonateTokenInput as OAuthCreateImpersonateTokenGraphQLInput,
  type OAuthImpersonateTokens,
} from '@api/graphql.js';
import type {
  OAuthCreateImpersonateTokenInput,
  OAuthCreateImpersonateTokenResponse,
} from '@app/o-auth/flows/index.js';
import { OAuthCreateImpersonateTokenHandler } from '@app/o-auth/flows/index.js';
import { Auth } from '@aurora/decorators/index.js';
// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects).
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import {
  ForbiddenException,
  Injectable,
  ParseUUIDPipe,
  type ArgumentMetadata,
} from '@nestjs/common';
import { Args, Context, Mutation, Resolver } from '@nestjs/graphql';
import type { Request } from 'express';

/**
 * GraphQL transport of the impersonate-token flow (mutation: `oAuthCreateImpersonateToken`). Pure
 * transport layer:
 *   - `@Auth('oAuth.credential.impersonalize')` (class-level) enforces the JWT + permission gate
 *     BEFORE this method ever runs.
 *   - Resolves the requester from the authenticated principal (`@CurrentAccount()`), NEVER from
 *     the client-supplied `payload` — the caller cannot claim to be someone else.
 *   - Extracts request metadata (ipAddress, userAgent) from the raw request.
 *   - Maps `OAuthCreateImpersonateTokenResponse` to the GraphQL `OAuthImpersonateTokens` shape.
 *
 * ALL business logic — the three anti-escalation vetoes, the target checks, issuance, and the
 * audit write — lives in `OAuthCreateImpersonateTokenHandler` / its service. This resolver holds
 * none of it and calls `handler.main(input)` exactly once.
 */
@Injectable()
@Resolver()
@Auth('oAuth.credential.impersonalize')
export class OAuthCreateImpersonateTokenResolver {
  constructor(private readonly handler: OAuthCreateImpersonateTokenHandler) {}

  /**
   * @rule BR-OAUTH-CREDENTIAL-005 — the answer is a token, so only an `Authorization` header gets
   * it: the session cookie, which authenticates a request with no such header, would give it to any
   * script in the page. A browser session uses `POST /auth/impersonation`.
   */
  @Mutation('oAuthCreateImpersonateToken')
  async oAuthCreateImpersonateToken(
    @CurrentAccount() currentAccount: AuthenticatedAccount,
    @Args('payload') payload: OAuthCreateImpersonateTokenGraphQLInput,
    @Context() context: { req: Request },
  ): Promise<OAuthImpersonateTokens> {
    if (context.req.headers.authorization === undefined) {
      throw new ForbiddenException('This mutation accepts only a Bearer token.');
    }

    // S1 fix (judgment day, round 1): validate targetAccountId with the SAME pipe the REST
    // controller uses (`@Body('targetAccountId', ParseUUIDPipe)`, the F9 fix) — GraphQL has no
    // per-nested-field pipe wiring (`@Args('payload')` binds the whole input object, not
    // `payload.targetAccountId`), so the pipe is invoked programmatically instead. Without this,
    // a malformed id reached the loader, Postgres raised 22P02 invalid-uuid, and the handler's
    // bare `catch` around the strict permission load (F3, fail-closed) reported it as 503
    // impersonation_permission_refresh_failed instead of the 400 a client-input error deserves.
    const targetAccountId = await new ParseUUIDPipe().transform(
      payload.targetAccountId,
      {} as ArgumentMetadata,
    );

    const input: OAuthCreateImpersonateTokenInput = {
      targetAccountId,
      requesterAccountId: currentAccount.id,
      requesterImpersonatedBy: currentAccount.impersonatedBy,
      requesterAudience: currentAccount.audience,
      ipAddress: extractIp(context.req),
      userAgent: extractUserAgent(context.req),
    };

    const response = await this.handler.main(input);
    return mapToOAuthImpersonateTokens(response);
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

function mapToOAuthImpersonateTokens(
  response: OAuthCreateImpersonateTokenResponse,
): OAuthImpersonateTokens {
  return {
    accessToken: response.accessToken,
    tokenType: response.tokenType,
    expiresIn: response.expiresIn,
  };
}
