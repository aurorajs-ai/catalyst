import type { INestApplication } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';

/** The origins that `APP_CORS_ORIGIN` lists, comma-separated; empty when it is not set. */
export function parseAllowedOrigins(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

/**
 * CORS. When APP_CORS_ORIGIN is set (comma-separated allowlist), enable credentialed CORS so the
 * Authorization Code continue-flow works cross-origin: the hub frontend POSTs the
 * credentials to POST /api/o-auth/sign-in with `withCredentials` and the backend must accept
 * them and set the `hub_session` cookie. A credentialed response cannot use a wildcard origin,
 * so the allowlist is explicit. With APP_CORS_ORIGIN unset, fall back to the previous open
 * (credential-less) behavior.
 */
export function applyCors(app: INestApplication, configService: ConfigService): void {
  const corsOrigin = configService.get<string>('APP_CORS_ORIGIN');
  if (corsOrigin) {
    app.enableCors({ origin: parseAllowedOrigins(corsOrigin), credentials: true });
    return;
  }

  // Open (credential-less) CORS responds with a wildcard origin, which the CORS spec
  // forbids on credentialed requests: the SSO continue-flow (sign-in with ?continue= →
  // POST /api/o-auth/sign-in with withCredentials for the hub_session cookie) is blocked
  // by the browser AT PREFLIGHT, so the request never reaches this server and no backend
  // log reveals the failure. Bootstrap is the only layer where it can be surfaced.
  new Logger('Bootstrap').warn(
    'APP_CORS_ORIGIN is not set: falling back to open CORS without credentials. ' +
      'Logins with OAUTH_STRATEGY=local-provider keep working, but the SSO continue-flow ' +
      '(satellites with OAUTH_STRATEGY=aurora-hub) will fail silently at the browser preflight. ' +
      'Set APP_CORS_ORIGIN to the hub frontend origin(s), comma-separated.',
  );
  app.enableCors();
}
