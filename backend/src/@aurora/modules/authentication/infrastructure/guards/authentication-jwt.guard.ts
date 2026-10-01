import { Api } from '@aurorajs.dev/core-back';
import { ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthGuard } from '@nestjs/passport';
import { Observable } from 'rxjs';
import { createAnonymousAccount } from '../../domain/anonymous-account.js';
import { InvalidTokenError } from '../../domain/errors/index.js';
import { resolveAuthenticationMode } from '../../domain/resolve-authentication-mode.js';

@Injectable()
export class AuthenticationJwtGuard extends AuthGuard('jwt') {
  constructor(private readonly configService: ConfigService) {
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
      request.user = createAnonymousAccount();
      return true;
    }

    // JWT modes: delegate to passport (the existing path is unchanged).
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
    return user;
  }
}
