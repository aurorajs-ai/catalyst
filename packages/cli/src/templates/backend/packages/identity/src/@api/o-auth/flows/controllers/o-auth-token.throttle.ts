import { oAuthParseBasicAuth } from '@app/o-auth/shared/index.js';
import type { ExecutionContext } from '@nestjs/common';
import { normalizeIp } from '@nestjs/throttler';
import type { Request } from 'express';

const PUBLIC_LIMIT = Number(process.env.THROTTLE_OAUTH_TOKEN_LIMIT ?? 5);
const CONFIDENTIAL_LIMIT = Number(process.env.THROTTLE_OAUTH_CONFIDENTIAL_CLIENT_LIMIT ?? 120);
const TTL_MS = Number(process.env.THROTTLE_OAUTH_TOKEN_TTL_MS ?? 60_000);

/** Empty for a request without a readable Basic header: it spends the public budget. */
const basicClientId = (req: Record<string, any>): string =>
  oAuthParseBasicAuth((req as Request).headers.authorization).clientId;

/**
 * Budget of the token and revocation endpoints. A request with HTTP Basic has its own, per
 * `client_id` and IP, because a satellite backend renews the sessions of all its users from one
 * address. The guard runs before authentication, so failed attempts count too.
 */
export const OAUTH_TOKEN_THROTTLE = {
  default: {
    limit: (context: ExecutionContext): number =>
      basicClientId(context.switchToHttp().getRequest()) ? CONFIDENTIAL_LIMIT : PUBLIC_LIMIT,
    ttl: TTL_MS,
    getTracker: (req: Record<string, any>): string => {
      const clientId = basicClientId(req);
      const ip = normalizeIp(req.ip);
      return clientId ? `${ip} ${clientId}` : ip;
    },
  },
};
