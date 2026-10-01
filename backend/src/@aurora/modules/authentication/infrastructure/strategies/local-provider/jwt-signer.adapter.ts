import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createPublicKey, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { TokenIssuanceDisabledError } from '../../../domain/errors/index.js';
import { buildKeyId } from '../../../domain/key-id.js';
import type { IHubSessionManager, IJwtSigner, SignedToken } from '../../../domain/ports/index.js';
import { resolveAuthenticationMode } from '../../../domain/resolve-authentication-mode.js';
import {
  ACCESS_TOKEN_TYP,
  HUB_SESSION_TOKEN_TYP,
  TOKEN_ISSUER,
} from '../../../domain/token-format.js';

const DEFAULT_SESSION_TTL_SECONDS = 28800; // 8 hours

const DEFAULT_PRIVATE_KEY_PATH = './.keys/oauth-private.key';
const DEFAULT_ACCESS_TTL_SECONDS = 3600;
const DEFAULT_REFRESH_TTL_SECONDS = 2592000;
const DEFAULT_IMPERSONATION_TTL_SECONDS = 900;
// F12 (security review, gate 12.2): a misconfigured impersonation TTL must never mint a token
// with a nonsensical (NaN/negative) or implausibly long lifetime. Capped at the normal
// access-token default — impersonation is short-lived BY DESIGN; a valid config value can never
// legitimately need to exceed a normal session's own lifetime.
const MAX_IMPERSONATION_TTL_SECONDS = 3600;
const REFRESH_TOKEN_BYTES = 48; // 48 bytes → 64 chars in base64url (no padding)

/**
 * F12: validates a configured TTL is a finite, positive number within a sane upper bound before
 * trusting it. Falls back to `DEFAULT_IMPERSONATION_TTL_SECONDS` (logging why) on any failure —
 * scoped to `JWT_IMPERSONATION_TTL_SECONDS` only; the pre-existing
 * JWT_ACCESS_TTL_SECONDS/JWT_REFRESH_TTL_SECONDS parsing is untouched (out of this change's lane).
 */
function parseImpersonationTtlSeconds(raw: string | number, logger: Logger): number {
  const parsed = Number(raw);
  if (Number.isFinite(parsed) && parsed > 0 && parsed <= MAX_IMPERSONATION_TTL_SECONDS) {
    return parsed;
  }

  logger.warn(
    `[JwtSignerAdapter] JWT_IMPERSONATION_TTL_SECONDS="${String(raw)}" is not a finite value in ` +
      `(0, ${MAX_IMPERSONATION_TTL_SECONDS}] — falling back to the default of ` +
      `${DEFAULT_IMPERSONATION_TTL_SECONDS}s`,
  );
  return DEFAULT_IMPERSONATION_TTL_SECONDS;
}

/**
 * Single adapter implementing both IJwtSigner (access/refresh token issuance) and
 * IHubSessionManager (hub_session sign/verify + access token verification).
 *
 * Both concerns use the same RS256 key pair, so a single adapter avoids duplicating
 * the key-loading logic. The two DI tokens (JWT_SIGNER and HUB_SESSION_MANAGER) both
 * point here via `useExisting` in their respective providers.
 */
@Injectable()
export class JwtSignerAdapter implements IJwtSigner, IHubSessionManager {
  private readonly logger = new Logger(JwtSignerAdapter.name);
  private readonly mode: 'none' | 'aurora-hub' | 'local-provider';
  private readonly jwtService: JwtService | null;
  private readonly accessTtlSeconds: number;
  private readonly refreshTtlSeconds: number;
  private readonly sessionTtlSeconds: number;
  private readonly impersonationTtlSeconds: number;
  private readonly keyId: string;

  constructor(configService: ConfigService) {
    this.mode = resolveAuthenticationMode(configService.get<string>('OAUTH_STRATEGY'));

    if (this.mode !== 'local-provider') {
      // In none or aurora-hub mode: skip readFileSync entirely. Local RSA key material
      // is only required for local-provider mode. In aurora-hub mode the hub owns the
      // signing key; in none mode token issuance is disabled. signAccess/signRefresh/
      // signHubSession will throw a clear error if invoked in either dormant mode.
      this.jwtService = null;
      this.accessTtlSeconds = DEFAULT_ACCESS_TTL_SECONDS;
      this.refreshTtlSeconds = DEFAULT_REFRESH_TTL_SECONDS;
      this.sessionTtlSeconds = DEFAULT_SESSION_TTL_SECONDS;
      this.impersonationTtlSeconds = DEFAULT_IMPERSONATION_TTL_SECONDS;
      this.keyId = '';
      return;
    }

    const privateKeyPath = configService.get<string>(
      'OAUTH_PRIVATE_KEY_PATH',
      DEFAULT_PRIVATE_KEY_PATH,
    );
    // Read the private key synchronously at construction time. Fail-fast: if the file is missing
    // or unreadable, the application crashes at bootstrap (consistent with the OAUTH_STRATEGY
    // factory's fail-fast policy) rather than at the first token request.
    const privateKey = readFileSync(privateKeyPath, 'utf-8');

    // Derive the public key from the private key so verification is self-contained — no
    // separate public key file required. RS256 verify() requires publicKey; without it,
    // JwtService.verify() throws "secret or public key must be provided".
    const publicKey = createPublicKey({ key: privateKey, format: 'pem' })
      .export({ format: 'pem', type: 'spki' })
      .toString();

    this.accessTtlSeconds = Number(
      configService.get<string | number>('JWT_ACCESS_TTL_SECONDS', DEFAULT_ACCESS_TTL_SECONDS),
    );
    this.refreshTtlSeconds = Number(
      configService.get<string | number>('JWT_REFRESH_TTL_SECONDS', DEFAULT_REFRESH_TTL_SECONDS),
    );
    this.sessionTtlSeconds = Number(
      configService.get<string | number>('OAUTH_SESSION_COOKIE_TTL', DEFAULT_SESSION_TTL_SECONDS),
    );
    this.impersonationTtlSeconds = parseImpersonationTtlSeconds(
      configService.get<string | number>(
        'JWT_IMPERSONATION_TTL_SECONDS',
        DEFAULT_IMPERSONATION_TTL_SECONDS,
      ),
      this.logger,
    );

    this.keyId = buildKeyId(publicKey);

    this.jwtService = new JwtService({
      privateKey,
      publicKey,
      signOptions: {
        algorithm: 'RS256',
        issuer: TOKEN_ISSUER,
        keyid: this.keyId,
      },
    });
  }

  async signAccess(
    payload: { sub: string; jti: string; clientId: string; act?: { sub: string } },
    options?: { ttlSeconds?: number },
  ): Promise<SignedToken> {
    if (!this.jwtService) {
      // Typed (C12) so a caller can tell the MODE LIMITATION from a genuine signing failure below
      // and stop reporting both as the same thing. Message unchanged.
      throw new TokenIssuanceDisabledError(this.mode);
    }

    // Explicit override wins; absent one, an impersonation token (act present) defaults to its
    // own, independently-configured TTL instead of the normal access-token lifetime.
    const ttlSeconds =
      options?.ttlSeconds ?? (payload.act ? this.impersonationTtlSeconds : this.accessTtlSeconds);

    // `act` forwarded only when present — never emitted as `act: undefined` (would still show up
    // as an own enumerable key with `undefined` value on some JWT signers).
    const claims = {
      sub: payload.sub,
      client_id: payload.clientId,
      ...(payload.act ? { act: payload.act } : {}),
    };

    const token = await this.jwtService.signAsync(claims, {
      expiresIn: ttlSeconds,
      jwtid: payload.jti,
      audience: payload.clientId,
      header: { alg: 'RS256', typ: ACCESS_TOKEN_TYP, kid: this.keyId },
    });
    const expiresAt = new Date(Date.now() + ttlSeconds * 1000);
    return { token, expiresAt };
  }

  async signRefresh(): Promise<SignedToken> {
    if (!this.jwtService) {
      // Typed (C12) so a caller can tell the MODE LIMITATION from a genuine signing failure.
      throw new TokenIssuanceDisabledError(this.mode);
    }

    // Refresh tokens are OPAQUE per RFC 6749 — not JWTs. Validation is DB-lookup only,
    // so signing is unnecessary and rotation of the JWT signing key does not invalidate
    // active refresh tokens.
    const token = randomBytes(REFRESH_TOKEN_BYTES).toString('base64url');
    const expiresAt = new Date(Date.now() + this.refreshTtlSeconds * 1000);
    return Promise.resolve({ token, expiresAt });
  }

  signHubSession(sessionId: string, accountId: string): string {
    if (!this.jwtService) {
      // Typed (C12) so a caller can tell the MODE LIMITATION from a genuine signing failure.
      throw new TokenIssuanceDisabledError(this.mode);
    }
    return this.jwtService.sign(
      { sub: accountId },
      {
        expiresIn: this.sessionTtlSeconds,
        jwtid: sessionId,
        header: { alg: 'RS256', typ: HUB_SESSION_TOKEN_TYP, kid: this.keyId },
      },
    );
  }

  verifyHubSession(token: string): { sessionId: string; accountId: string } | null {
    const verified = this.verifyOfType(token, HUB_SESSION_TOKEN_TYP);
    if (!verified || typeof verified.sub !== 'string' || typeof verified.jti !== 'string') {
      return null;
    }
    return { sessionId: verified.jti, accountId: verified.sub };
  }

  verifyAccessToken(
    token: string,
  ): { jti: string; accountId: string; actorId: string | null } | null {
    const verified = this.verifyOfType(token, ACCESS_TOKEN_TYP);
    if (!verified || typeof verified.sub !== 'string' || typeof verified.jti !== 'string') {
      return null;
    }
    const actorId =
      typeof verified.act === 'object' &&
      verified.act !== null &&
      typeof (verified.act as { sub?: unknown }).sub === 'string'
        ? (verified.act as { sub: string }).sub
        : null;
    return { jti: verified.jti, accountId: verified.sub, actorId };
  }

  /**
   * Verifies signature, algorithm and issuer, then requires the JOSE header `typ` to be the one
   * expected: both token kinds share this key, so `typ` is the only thing that stops one kind
   * from being accepted as the other. Returns the payload, or null on any failure.
   */
  private verifyOfType(token: string, expectedTyp: string): Record<string, unknown> | null {
    if (!this.jwtService) return null;
    try {
      const { header, payload } = this.jwtService.verify<{
        header: { typ?: string };
        payload: Record<string, unknown>;
      }>(token, { algorithms: ['RS256'], issuer: TOKEN_ISSUER, complete: true });
      return header.typ === expectedTyp ? payload : null;
    } catch {
      return null;
    }
  }
}
