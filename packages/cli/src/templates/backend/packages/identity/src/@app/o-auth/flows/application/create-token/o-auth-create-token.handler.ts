import { Injectable } from '@nestjs/common';
import {
  InvalidClientError,
  InvalidRequestError,
  UnsupportedGrantTypeError,
} from '../../domain/errors/index.js';
import type { OAuthCreateTokenInput, OAuthCreateTokenResponse } from '../../domain/flows.types.js';
import { OAuthCreateTokenAuthorizationCodeService } from './services/o-auth-create-token-authorization-code.service.js';
import { OAuthCreateTokenClientCredentialsService } from './services/o-auth-create-token-client-credentials.service.js';
import { OAuthCreateTokenRefreshService } from './services/o-auth-create-token-refresh.service.js';

/**
 * Composite handler for OAuth2 token issuance. `OAuthCreateTokenController` (REST
 * `POST /api/o-auth/token`) parses its on-wire shape into an `OAuthCreateTokenInput` and calls
 * `handler.main(input)`. This handler owns:
 *   - Client identification presence (RFC 6749 §2.3.1) → `invalid_client`. Only `clientId` is
 *     checked here: a public client has no secret, and whether the identification matches the
 *     application's declared `tokenEndpointAuthMethod` is decided by the services.
 *   - Grant-required field validation (RFC 6749 §5.2) → `invalid_request`.
 *   - Unsupported grant rejection (RFC 6749 §5.2) → `unsupported_grant_type`.
 *   - Dispatch between the REFRESH_TOKEN, AUTHORIZATION_CODE and CLIENT_CREDENTIALS sub-services.
 *
 * The transport MUST NOT replicate ANY of this. It just extracts fields from the on-wire
 * format and passes them as-is. See skill `catalyst-handler-composer` →
 * "Composite handlers" section for the convention.
 *
 * Architecture: per Aurora's handler-vs-service split, the handler ORCHESTRATES and
 * VALIDATES; the services PERSIST. `OAuthCreateTokenRefreshService`,
 * `OAuthCreateTokenAuthorizationCodeService` and `OAuthCreateTokenClientCredentialsService` are
 * the variant-specific services that compose the aggregate (access token, refresh token except
 * for client credentials, credential audit row) and write to repos.
 */
@Injectable()
export class OAuthCreateTokenHandler {
  constructor(
    private readonly refreshService: OAuthCreateTokenRefreshService,
    private readonly authCodeService: OAuthCreateTokenAuthorizationCodeService,
    private readonly clientCredentialsService: OAuthCreateTokenClientCredentialsService,
  ) {}

  async main(input: OAuthCreateTokenInput): Promise<OAuthCreateTokenResponse> {
    // RFC 6749 §2.3.1 — every grant requires the client to identify itself. An empty clientId
    // means the transport found neither Basic credentials nor a `client_id` parameter.
    if (!input.clientId) {
      throw new InvalidClientError();
    }

    if (input.grantType === 'REFRESH_TOKEN') {
      // RFC 6749 §6 — REFRESH_TOKEN grant requires the `refresh_token` parameter.
      const refreshToken = input.refreshToken?.trim();
      if (!refreshToken) throw new InvalidRequestError();

      return this.refreshService.main({
        clientId: input.clientId,
        clientSecret: input.clientSecret,
        clientAuthMethod: input.clientAuthMethod,
        refreshToken,
        resource: input.resource,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
      });
    }

    if (input.grantType === 'AUTHORIZATION_CODE') {
      // RFC 6749 §4.1.3 — AUTHORIZATION_CODE grant requires `code`, `redirect_uri`, and `code_verifier`.
      const code = input.code?.trim();
      const redirectUri = input.redirectUri?.trim();
      const codeVerifier = input.codeVerifier?.trim();
      if (!code || !redirectUri || !codeVerifier) throw new InvalidRequestError();

      return this.authCodeService.main({
        clientId: input.clientId,
        clientSecret: input.clientSecret,
        clientAuthMethod: input.clientAuthMethod,
        code,
        redirectUri,
        codeVerifier,
        resource: input.resource,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
      });
    }

    if (input.grantType === 'CLIENT_CREDENTIALS') {
      // RFC 6749 §4.4.2 — no grant-specific parameter beyond the client; `scope` is not read.
      return this.clientCredentialsService.main({
        clientId: input.clientId,
        clientSecret: input.clientSecret,
        clientAuthMethod: input.clientAuthMethod,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
      });
    }

    // grantType === 'UNSUPPORTED' — the transport could not map the on-wire grant string
    // to a supported canonical value. RFC 6749 §5.2 → `unsupported_grant_type`.
    throw new UnsupportedGrantTypeError();
  }
}
