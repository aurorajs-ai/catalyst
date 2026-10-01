import type { OAuthCreateImpersonateTokenInput } from '@app/o-auth/flows/index.js';
import { OAuthCreateImpersonateTokenHandler } from '@app/o-auth/flows/index.js';
import { Auth } from '@aurora/decorators/index.js';
// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects).
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
  Post,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';

/** RFC 6749 §5.1 member names; the GraphQL twin keeps its camelCase fields. */
export interface OAuthImpersonateTokenRestResponse {
  access_token: string;
  token_type: 'Bearer';
  expires_in: number;
}

/**
 * REST endpoint `POST /api/o-auth/impersonate`. Pure transport layer:
 *   - `@Auth('oAuth.credential.impersonalize')` (class-level) enforces the JWT + permission gate
 *     BEFORE this method ever runs.
 *   - `ParseUUIDPipe` on `targetAccountId` (F9, security review gate 12.2) rejects a missing or
 *     malformed value with 400 BEFORE it ever reaches `handler.main()`. Without it, a malformed
 *     value flowed straight into `accountLoader.loadById`, which queries Postgres with
 *     `WHERE id = '<value>'` on a `uuid` column — an invalid literal is a raw DB exception, not a
 *     client-input error. `class-validator` is NOT installed anywhere in this backend (verified:
 *     no package, no existing `@IsUUID`/DTO-validation precedent to mirror), so this uses the
 *     stock `@nestjs/common` pipe instead of introducing a new dependency for one field.
 *   - Resolves the requester from the authenticated principal (`@CurrentAccount()`), NEVER from
 *     the request body — the caller cannot claim to be someone else.
 *   - Extracts request metadata (ipAddress, userAgent) for the audit row.
 *   - Maps the handler's camelCase result to the RFC 6749 §5.1 member names.
 *
 * ALL business logic — the three anti-escalation vetoes, the target checks, issuance, and the
 * audit write — lives in `OAuthCreateImpersonateTokenHandler` / its service. This controller
 * holds none of it and calls `handler.main(input)` exactly once.
 *
 * See skill `catalyst-handler-composer` → "Composite handlers" section.
 */
@Controller('o-auth')
@Auth('oAuth.credential.impersonalize')
export class OAuthCreateImpersonateTokenController {
  constructor(private readonly handler: OAuthCreateImpersonateTokenHandler) {}

  // S2 fix (judgment day, round 1): NestJS answers 201 by default for a bare @Post, but the
  // delta spec scenario "REST endpoint delegates to the same composite handler" requires HTTP
  // 200 for this flow — impersonation issues a credential over an existing, already-authorized
  // session rather than creating a new resource, matching the semantics of the other o-auth
  // flow endpoints. Code and spec must agree; the spec was correct, the code was not.
  @HttpCode(HttpStatus.OK)
  @Post('impersonate')
  async main(
    @CurrentAccount() currentAccount: AuthenticatedAccount,
    @Body('targetAccountId', ParseUUIDPipe) targetAccountId: string,
    @Headers('user-agent') userAgent: string | undefined,
    @Req() req: Request,
  ): Promise<OAuthImpersonateTokenRestResponse> {
    const input: OAuthCreateImpersonateTokenInput = {
      targetAccountId,
      requesterAccountId: currentAccount.id,
      requesterImpersonatedBy: currentAccount.impersonatedBy,
      requesterAudience: currentAccount.audience,
      ipAddress: req.ip ?? null,
      userAgent: userAgent ?? null,
    };

    const response = await this.handler.main(input);
    return {
      access_token: response.accessToken,
      token_type: response.tokenType,
      expires_in: response.expiresIn,
    };
  }
}
