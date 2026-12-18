import type { INestApplication } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';

export interface SecurityHeadersOptions {
  /** `GRAPHQL_PLAYGROUND=true`: the GraphiQL page is served at `GET /graphql`. */
  graphqlPlayground: boolean;
}

/**
 * Sends the HTTP security headers (CSP, HSTS, X-Frame-Options, …) on every response, through Helmet.
 *
 * Called from `main.ts` and from the e2e test: a `TestingModule` app never runs the bootstrap.
 *
 * `Cross-Origin-Resource-Policy` is `cross-origin`, not Helmet's `same-origin`: the frontend
 * loads public storage files (images, documents) from the backend origin, which is another
 * origin. CORS (`APP_CORS_ORIGIN`) already limits who reads the API.
 *
 * The GraphiQL page loads React and GraphiQL from unpkg.com and boots with an inline script, which
 * the strict CSP blocks. With the playground on, only `GET /graphql` gets a CSP that allows them;
 * production never turns the playground on.
 */
export const applySecurityHeaders = (
  app: INestApplication,
  options: SecurityHeadersOptions,
): void => {
  const crossOriginResourcePolicy = { policy: 'cross-origin' } as const;
  const strict = helmet({ crossOriginResourcePolicy });

  if (!options.graphqlPlayground) {
    app.use(strict);
    return;
  }

  const graphiql = helmet({
    crossOriginResourcePolicy,
    contentSecurityPolicy: {
      directives: { 'script-src': ["'self'", "'unsafe-inline'", 'https://unpkg.com'] },
    },
  });
  app.use((request: Request, response: Response, next: NextFunction) =>
    request.method === 'GET' && request.path === '/graphql'
      ? graphiql(request, response, next)
      : strict(request, response, next),
  );
};
