import { parseAllowedOrigins } from '@aurora/services/index.js';
import { Api, REQUEST_CONTEXT_ACTOR_KIND, RequestContext } from '@aurorajs.dev/core-back';
import {
  ConflictException,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import type { Request } from 'express';
import { timingSafeEqual } from 'node:crypto';
import { Observable } from 'rxjs';
import { createAnonymousAccount } from '../../domain/anonymous-account.js';
import { InvalidTokenError } from '../../domain/errors/index.js';
import type { AuthenticatedAccount } from '../../domain/ports/account-loader.port.js';
import {
  BROWSER_SESSION_KEY_HEADER,
  BROWSER_SESSION_RESOLUTION_KIND,
  type IBrowserSessionResolver,
} from '../../domain/ports/browser-session-resolver.port.js';
import { BROWSER_SESSION_RESOLVER } from '../../domain/ports/browser-session-resolver.token.js';
import { resolveAuthenticationMode } from '../../domain/resolve-authentication-mode.js';
import { keepSessionAccessToken } from '../strategies/access-token-extractor.js';
import { authenticatedAccountToRequestIdentity } from './authenticated-account-to-request-identity.js';
import { BearerOnly } from './bearer-only.decorator.js';

/**
 * The session token of each request, shared by the guard of every protected root field: each module
 * holds its own guard instance, so neither map can live in one.
 */
const sessionTokens = new WeakMap<Request, Promise<string | null>>();
const renewedSessionTokens = new WeakMap<Request, Promise<string | null>>();

@Injectable()
export class AuthenticationJwtGuard extends AuthGuard('jwt') {
  private readonly logger = new Logger(AuthenticationJwtGuard.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly reflector: Reflector,
    @Inject(BROWSER_SESSION_RESOLVER) private readonly sessionResolver: IBrowserSessionResolver,
  ) {
    super();
  }

  override canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const mode = resolveAuthenticationMode(this.configService.get<string>('OAUTH_STRATEGY'));

    if (mode === 'none') {
      // Short-circuit: inject an anonymous account and allow the request through.
      // AuthorizationPermissionsGuard (unchanged) handles permission checks:
      // dPermissions.all=[] lets through public endpoints and rejects @Auth('x') with 403.
      const request = Api.getRequestFromExecutionContext<{ user?: unknown }>(context);
      const anonymousAccount = createAnonymousAccount();
      request.user = anonymousAccount;
      // The request-context middleware opened the context; the guard only fills the identity.
      RequestContext.setIdentity({
        actor: { kind: REQUEST_CONTEXT_ACTOR_KIND.ANONYMOUS, id: anonymousAccount.id },
        impersonatedBy: null,
        tenants: [],
      });
      return true;
    }

    const request = this.getRequest<Request>(context);
    if (this.usesCookieSession(context, request)) {
      return this.activateCookieSession(context, request);
    }
    return super.canActivate(context);
  }

  // override the getRequest() method for return request from graphql or rest api.
  getRequest<Request>(context: ExecutionContext): Request {
    return Api.getRequestFromExecutionContext(context);
  }

  /**
   * Single place that renders a bearer rejection (RFC 6750 §3): 401, body
   * `{ statusCode, error: 'invalid_token', error_description }`, plus `WWW-Authenticate` on HTTP
   * responses. `InvalidTokenError` comes from the strategy (`validate`); a passport-level failure
   * (expired, bad signature, no token) arrives in `info` and gets a fixed description. Any other `err` is an infrastructure
   * failure and surfaces as such, not as a 401.
   * Not weakened by `none` mode, which never reaches this method.
   */
  handleRequest<AccountResponse>(
    err: unknown,
    user: AccountResponse,
    info: unknown,
    context: ExecutionContext,
  ): AccountResponse {
    if (err && !(err instanceof InvalidTokenError)) {
      throw err;
    }
    if (err || !user) {
      // `info.message` is passport-jwt's own text (e.g. "jwt audience invalid. expected: <app
      // code>") and discloses internals, so it is never echoed. Only `InvalidTokenError`
      // descriptions are ours to show.
      const description =
        err instanceof InvalidTokenError
          ? err.description
          : 'The access token is missing or invalid.';

      if (context.getType() === 'http') {
        context
          .switchToHttp()
          .getResponse<{ setHeader(name: string, value: string): void }>()
          .setHeader('WWW-Authenticate', 'Bearer error="invalid_token"');
      }

      throw new UnauthorizedException({
        statusCode: 401,
        error: 'invalid_token',
        error_description: description,
      });
    }
    // Success path only: a 401 writes nothing. The account on `request.user` stays the source of
    // truth; the context takes a copy. GraphQL runs the guard once per protected root field of the
    // same request, always with the same account, so a repeated write is idempotent.
    RequestContext.setIdentity(authenticatedAccountToRequestIdentity(user as AuthenticatedAccount));
    return user;
  }

  private usesCookieSession(context: ExecutionContext, request: Request): boolean {
    // Any `Authorization` header, valid or not, is the only credential of its request.
    if (request.headers.authorization !== undefined) return false;
    if (this.reflector.getAllAndOverride(BearerOnly, [context.getHandler(), context.getClass()])) {
      return false;
    }
    return this.sessionResolver.hasSessionCookie(request);
  }

  /**
   * A parallel request can rotate the token pair between the read of the session and its check, and
   * a rotation revokes the previous token at once. So a refused token is resolved one more time.
   */
  private async activateCookieSession(
    context: ExecutionContext,
    request: Request,
  ): Promise<boolean> {
    this.assertNotForged(request);
    const token = await this.shareForRequest(sessionTokens, context, request);
    try {
      return await (super.canActivate(context) as Promise<boolean>);
    } catch (error) {
      if (!(error instanceof UnauthorizedException)) throw error;

      const renewed = await this.shareForRequest(renewedSessionTokens, context, request);
      if (renewed === token) throw error;

      // The challenge of the first refusal would otherwise travel with a successful answer.
      if (context.getType() === 'http') {
        context.switchToHttp().getResponse().removeHeader('WWW-Authenticate');
      }
      return super.canActivate(context) as Promise<boolean>;
    }
  }

  private shareForRequest(
    resolutions: WeakMap<Request, Promise<string | null>>,
    context: ExecutionContext,
    request: Request,
  ): Promise<string | null> {
    let resolution = resolutions.get(request);
    if (!resolution) {
      resolution = this.resolveSession(context, request);
      resolutions.set(request, resolution);
    }
    return resolution;
  }

  /** Makes the token of the session the token of the request, or renders why there is none. */
  private async resolveSession(
    context: ExecutionContext,
    request: Request,
  ): Promise<string | null> {
    const resolution = await this.sessionResolver.resolve(request);

    switch (resolution.kind) {
      case BROWSER_SESSION_RESOLUTION_KIND.NONE:
        return null;
      case BROWSER_SESSION_RESOLUTION_KIND.UNAVAILABLE:
        throw new ServiceUnavailableException({
          statusCode: 503,
          error: 'session_unavailable',
          error_description: 'The session cannot be renewed now.',
        });
      case BROWSER_SESSION_RESOLUTION_KIND.ENDED:
        // Through `req.res`: the GraphQL context carries the request only.
        if (resolution.expiredCookie) request.res!.append('Set-Cookie', resolution.expiredCookie);
        return this.handleRequest(
          new InvalidTokenError('The browser session has ended.'),
          null,
          undefined,
          context,
        );
    }

    const { accessToken, identityKey } = resolution.session;
    if (!isSameKey(String(request.headers[BROWSER_SESSION_KEY_HEADER]), identityKey)) {
      throw new ConflictException({
        statusCode: 409,
        error: 'session_identity_changed',
        error_description: 'The identity of the session changed.',
      });
    }
    keepSessionAccessToken(request, accessToken);
    return accessToken;
  }

  /**
   * A page of another site can make the browser send the cookie, but it cannot set the custom header
   * without a preflight. A request without `Origin` is a same-origin read, which the header covers.
   */
  private assertNotForged(request: Request): void {
    const { origin } = request.headers;
    let cause: string | null = null;

    if (request.headers[BROWSER_SESSION_KEY_HEADER] === undefined) {
      cause = 'the header X-Aurora-Session is missing';
    } else if (
      origin !== undefined &&
      !parseAllowedOrigins(this.configService.get<string>('APP_CORS_ORIGIN')).includes(origin)
    ) {
      cause = `the Origin "${origin}" is not listed in APP_CORS_ORIGIN`;
    }
    if (!cause) return;

    this.logger.warn(`Cookie session request refused: ${cause}.`);
    throw new ForbiddenException({
      statusCode: 403,
      error: 'Forbidden',
      message: 'The request did not prove its origin.',
    });
  }
}

/** Constant-time: the identity key is what a forged request would have to guess. */
function isSameKey(presented: string, key: string): boolean {
  const received = Buffer.from(presented);
  const expected = Buffer.from(key);
  return received.length === expected.length && timingSafeEqual(received, expected);
}
