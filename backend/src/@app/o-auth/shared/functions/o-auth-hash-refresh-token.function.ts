import { createHash } from 'node:crypto';

/**
 * Digest under which a refresh token is stored and looked up: lowercase hex SHA-256. The token is
 * 384 random bits, so a fast unsalted hash is enough (there is nothing to brute-force) and it
 * keeps an exact, indexed lookup.
 */
export const oAuthHashRefreshToken = (refreshToken: string): string =>
  createHash('sha256').update(refreshToken).digest('hex');
