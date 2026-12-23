import type { Request } from 'express';
import { ExtractJwt } from 'passport-jwt';

const extractBearer = ExtractJwt.fromAuthHeaderAsBearerToken();

/** Held beside the request and never written to its headers: logs show what the client sent. */
const sessionAccessTokens = new WeakMap<object, string>();

/** For `AuthenticationJwtGuard`, once it accepted the cookie session of the request. */
export function keepSessionAccessToken(request: object, accessToken: string): void {
  sessionAccessTokens.set(request, accessToken);
}

/**
 * The access token of a request, for every reader of it. A request with an `Authorization` header,
 * valid or not, uses the header only; without one, the token is that of its cookie session.
 */
export function extractAccessToken(request: Request): string | null {
  if (request.headers.authorization !== undefined) return extractBearer(request);
  return sessionAccessTokens.get(request) ?? null;
}
