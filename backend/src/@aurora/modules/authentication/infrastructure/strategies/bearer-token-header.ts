import type { Request } from 'express';
import { ExtractJwt } from 'passport-jwt';

const extractBearer = ExtractJwt.fromAuthHeaderAsBearerToken();

/**
 * JOSE header `typ` of the request's bearer token, or `null` when there is no readable one.
 *
 * passport-jwt hands `validate` only the payload, so the header is read by decoding the raw bearer
 * again. That is safe only AFTER passport verified the signature, which covers the header: call
 * this from `validate`, never before verification.
 */
export function readBearerTokenTyp(req: Request): string | null {
  const token = extractBearer(req);
  if (!token) return null;

  try {
    const header = JSON.parse(Buffer.from(token.split('.')[0], 'base64url').toString('utf-8')) as {
      typ?: unknown;
    };
    return typeof header.typ === 'string' ? header.typ : null;
  } catch {
    return null;
  }
}
