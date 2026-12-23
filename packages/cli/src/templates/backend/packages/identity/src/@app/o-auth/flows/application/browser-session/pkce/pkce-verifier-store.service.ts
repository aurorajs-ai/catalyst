import { Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { oAuthSafeStringCompare } from '../../../../shared/functions/o-auth-safe-string-compare.function.js';

/** How long a browser has to complete a login it started; the login cookie lives as long. */
export const PKCE_LOGIN_TTL_MS = 5 * 60 * 1_000;

interface PkceLogin {
  verifier: string;
  loginTokenDigest: string;
  expiresAt: number;
}

/**
 * Server-side verifier store for the PKCE Authorization Code flow: it correlates the
 * `code_verifier` of `GET /auth/login` with the `state` that round-trips through the browser,
 * and with the login cookie of the browser that started it.
 *
 * In memory: several instances of one backend need sticky routing for the seconds of a login.
 *
 * DO NOT store the verifier on the client side (cookie, session) — that defeats PKCE for a
 * confidential BFF.
 */
@Injectable()
export class PkceVerifierStoreService {
  private readonly ttlMs: number;

  private readonly entries = new Map<string, PkceLogin>();

  /** @param ttlMs - Override for unit tests. */
  constructor(ttlMs: number = PKCE_LOGIN_TTL_MS) {
    this.ttlMs = ttlMs;
  }

  put(state: string, verifier: string, loginToken: string): void {
    this.dropExpired();
    this.entries.set(state, {
      verifier,
      loginTokenDigest: digest(loginToken),
      expiresAt: Date.now() + this.ttlMs,
    });
  }

  /**
   * The verifier of `state`, once, and only for the browser that started the login. Another
   * browser does not consume the entry: `state` travels in URLs, so whoever reads one could
   * otherwise cancel the login of its owner.
   */
  take(state: string, loginToken: string | null): string | null {
    const entry = this.entries.get(state);
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this.entries.delete(state);
      return null;
    }
    if (!loginToken || !oAuthSafeStringCompare(digest(loginToken), entry.loginTokenDigest)) {
      return null;
    }

    this.entries.delete(state);
    return entry.verifier;
  }

  /** Nobody takes an abandoned login. A `Map` keeps the insertion order, which is the expiry order. */
  private dropExpired(): void {
    for (const [state, entry] of this.entries) {
      if (Date.now() <= entry.expiresAt) return;
      this.entries.delete(state);
    }
  }
}

function digest(loginToken: string): string {
  return createHash('sha256').update(loginToken).digest('hex');
}
