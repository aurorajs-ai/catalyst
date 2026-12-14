import type { OAuthCreateTokenInput, OAuthCreateTokenResponse } from '@app/o-auth/flows/index.js';
import { InvalidClientError, OAuthCreateTokenHandler } from '@app/o-auth/flows/index.js';
import { oAuthIdentifyClient } from '@app/o-auth/shared/index.js';
import {
  Body,
  Controller,
  Header,
  Headers,
  HttpCode,
  Post,
  Req,
  Res,
  UnsupportedMediaTypeException,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';

const THROTTLE_LIMIT = Number(process.env.THROTTLE_OAUTH_TOKEN_LIMIT ?? 5);
const THROTTLE_TTL_MS = Number(process.env.THROTTLE_OAUTH_TOKEN_TTL_MS ?? 60_000);

/**
 * REST endpoint `POST /api/o-auth/token` per RFC 6749. Pure transport layer:
 *   - Enforces `application/x-www-form-urlencoded` (RFC 6749 §4.3 wire format).
 *   - Identifies the client: HTTP Basic credentials when present, otherwise the `client_id`
 *     form parameter with no secret (RFC 6749 §2.3.1). Which of the two is acceptable is the
 *     application's declared `tokenEndpointAuthMethod`, checked downstream.
 *   - Normalizes the wire `grant_type` string to the canonical `OAuthCreateTokenInput.grantType`.
 *   - Extracts request metadata (ipAddress, userAgent) for audit logging.
 *   - Renders `invalid_client` for a client that authenticated through the Authorization header
 *     with the `WWW-Authenticate: Basic` challenge (RFC 6749 §5.2), for every grant.
 *
 * ALL business logic — client authentication, grant-field validation, dispatch —
 * lives in `OAuthCreateTokenHandler`. The controller passes empty strings for missing
 * fields and lets the handler raise the RFC 6749 §5.2 errors.
 *
 * See skill `catalyst-handler-composer` → "Composite handlers" section.
 */
@Controller('o-auth')
export class OAuthCreateTokenController {
  constructor(private readonly handler: OAuthCreateTokenHandler) {}

  @Post('token')
  // RFC 6749 §5.1 — a successful token response is 200 OK, not Nest's default 201 for POST.
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: THROTTLE_LIMIT, ttl: THROTTLE_TTL_MS } })
  // RFC 6749 §5.1 — token responses must be served with no-store/no-cache headers so that
  // intermediaries do not retain credentials.
  @Header('Cache-Control', 'no-store')
  @Header('Pragma', 'no-cache')
  async main(
    @Headers('authorization') authorization: string | undefined,
    @Headers('content-type') contentType: string | undefined,
    @Headers('user-agent') userAgent: string | undefined,
    @Req() req: Request,
    @Body() body: Record<string, unknown>,
    @Res({ passthrough: true }) res: Response,
  ): Promise<OAuthCreateTokenResponse> {
    if (!contentType || !contentType.toLowerCase().includes('application/x-www-form-urlencoded')) {
      // Pure HTTP concern: the wire format requirement. NOT an RFC 6749 §5.2 OAuth error.
      throw new UnsupportedMediaTypeException();
    }

    const input: OAuthCreateTokenInput = {
      ...oAuthIdentifyClient(authorization, body.client_id),
      grantType: normalizeGrantType(body.grant_type),
      rawGrantType: typeof body.grant_type === 'string' ? body.grant_type : undefined,
      refreshToken: typeof body.refresh_token === 'string' ? body.refresh_token : undefined,
      // Authorization Code grant (RFC 6749 §4.1.3 + RFC 7636 PKCE)
      code: typeof body.code === 'string' ? body.code : undefined,
      redirectUri: typeof body.redirect_uri === 'string' ? body.redirect_uri : undefined,
      codeVerifier: typeof body.code_verifier === 'string' ? body.code_verifier : undefined,
      // RFC 8707 resource indicator (authorization_code and refresh_token grants). A repeated
      // parameter arrives as an array: stringified so it can never equal a single resource.
      resource: body.resource === undefined ? undefined : String(body.resource),
      ipAddress: req.ip ?? null,
      userAgent: userAgent ?? null,
    };

    try {
      return await this.handler.main(input);
    } catch (error) {
      // RFC 6749 §5.2: the challenge belongs only to a request that tried HTTP authentication.
      // RFC 7617 §2 requires the `realm` parameter.
      if (error instanceof InvalidClientError && input.clientAuthMethod === 'basic') {
        res.setHeader('WWW-Authenticate', 'Basic realm="o-auth"');
      }
      throw error;
    }
  }
}

/**
 * RFC 6749 wire-format `grant_type` strings → canonical `OAuthCreateTokenInput.grantType` enum.
 * This is pure transport mapping; the supported set is the handler's concern, expressed
 * by the `'UNSUPPORTED'` fallback that the handler rejects.
 */
function normalizeGrantType(raw: unknown): OAuthCreateTokenInput['grantType'] {
  if (raw === 'refresh_token') return 'REFRESH_TOKEN';
  if (raw === 'authorization_code') return 'AUTHORIZATION_CODE';
  if (raw === 'client_credentials') return 'CLIENT_CREDENTIALS';
  return 'UNSUPPORTED';
}
