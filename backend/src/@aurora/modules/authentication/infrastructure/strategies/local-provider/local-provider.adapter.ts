import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { readFileSync } from 'node:fs';
import type { StrategyOptionsWithRequest } from 'passport-jwt';
import { InvalidTokenError } from '../../../domain/errors/index.js';
import type { AuthenticatedAccount, IAuthenticationStrategy } from '../../../domain/ports/index.js';
import { resolveAuthenticationMode } from '../../../domain/resolve-authentication-mode.js';
import { ACCESS_TOKEN_TYP, readActorId, TOKEN_ISSUER } from '../../../domain/token-format.js';
import { extractAccessToken } from '../access-token-extractor.js';
import { AccessTokenLivenessService } from '../access-token-liveness.service.js';
import {
  AudienceConfinementService,
  INTERNAL_CALL_HEADER,
} from '../audience-confinement.service.js';
import { readBearerTokenTyp } from '../bearer-token-header.js';

const DEFAULT_PUBLIC_KEY_PATH = './.keys/oauth-public.key';

@Injectable()
export class LocalProviderAdapter implements IAuthenticationStrategy {
  private readonly publicKey: string;

  constructor(
    configService: ConfigService,
    private readonly accessTokenLiveness: AccessTokenLivenessService,
    private readonly audienceConfinement: AudienceConfinementService,
  ) {
    const mode = resolveAuthenticationMode(configService.get<string>('OAUTH_STRATEGY'));

    if (mode !== 'local-provider') {
      // In none or aurora-hub mode: skip readFileSync. Local RSA key material is only
      // required for local-provider mode. In aurora-hub mode the hub owns the signing
      // key and this adapter's validate()/getPassportOptions() are never invoked
      // (the factory returns AuroraHubConsumerAdapter instead). In none mode the guard
      // short-circuits before passport runs. An empty key is safe in both dormant modes.
      this.publicKey = '';
      return;
    }

    const publicKeyPath = configService.get<string>(
      'OAUTH_PUBLIC_KEY_PATH',
      DEFAULT_PUBLIC_KEY_PATH,
    );
    // Fail-fast at construction: if the public key file is missing or unreadable,
    // boot crashes here rather than the first request.
    this.publicKey = readFileSync(publicKeyPath, 'utf-8');
  }

  getPassportOptions(): StrategyOptionsWithRequest {
    return {
      jwtFromRequest: extractAccessToken,
      passReqToCallback: true,
      secretOrKey: this.publicKey,
      algorithms: ['RS256'],
      issuer: TOKEN_ISSUER,
    };
  }

  async validate(req: Request, payload: Record<string, unknown>): Promise<AuthenticatedAccount> {
    // Header read after passport verified the signature, so `typ` is authenticated. Both token
    // kinds share one key: without this check a hub session cookie would pass as a bearer.
    if (readBearerTokenTyp(req) !== ACCESS_TOKEN_TYP) {
      throw new InvalidTokenError('The token is not an access token.');
    }

    const accountId = typeof payload.sub === 'string' ? payload.sub : null;
    const tokenId = typeof payload.jti === 'string' ? payload.jti : null;
    if (!accountId || !tokenId) {
      throw new InvalidTokenError('The token lacks the sub or jti claim.');
    }

    // The audience rule is the choke point of every HTTP route (GraphQL, REST): a token issued to
    // the MCP resource is valid only at the MCP endpoint and for the internal loopback call.
    const audience = typeof payload.aud === 'string' ? payload.aud : null;
    this.audienceConfinement.assertAllowed({
      audience,
      // `originalUrl`, not `path`: Apollo mounts /graphql as a middleware, so `req.path` there is
      // relative to the mount ('/'). The query string is not part of the route.
      path: req.originalUrl?.split('?')[0],
      internalSecret: req.headers?.[INTERNAL_CALL_HEADER],
    });

    // Row, expiry, account and active checks: one shared implementation, also used at the
    // WebSocket handshake.
    const account = await this.accessTokenLiveness.assertLive(tokenId, accountId);

    // Per-request claims. They are applied to a copy of the account and never to the cached one:
    // the cache entry is keyed by account id alone and shared by every token of that account
    // (cache purity, D3 of add-account-impersonation).
    const actorId = readActorId(payload);

    // F5: ALWAYS return a copy, never the cached object by reference — a downstream mutation of
    // `req.user` would otherwise corrupt the entry every future request for this account reads.
    return { ...account, impersonatedBy: actorId, audience };
  }
}
