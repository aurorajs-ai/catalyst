// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects).
import {
  OAuthCreateSessionService,
  OAuthDrizzleSessionRepository,
  OAuthFindSessionByIdService,
} from '@app/o-auth/session/index.js';
import { InvalidTokenError } from '@aurora/modules/authentication/domain/errors/index.js';
import {
  HUB_SESSION_MANAGER,
  type IHubSessionManager,
} from '@aurora/modules/authentication/domain/ports/index.js';
import { AccessTokenLivenessService } from '@aurora/modules/authentication/infrastructure/strategies/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import { randomUUID } from 'node:crypto';

const COOKIE_NAME = 'hub_session';
const DEFAULT_TTL_SECONDS = 28800; // 8 hours

/**
 * Hub session cookie helper (Design Decision D2).
 *
 * Responsible for signing/verifying the hub_session JWT, setting/clearing the httpOnly cookie and
 * the server-side `o_auth_session` row each cookie names: a cookie is only as valid as its row, so
 * revoking the row (logout, deactivation, password change) ends the session. All cookie attributes
 * are env-driven.
 *
 * Uses the HUB_SESSION_MANAGER port (RS256 key pair) so the hub_session token uses the same
 * key pair as access tokens — single key-management concern.
 */
@Injectable()
export class OAuthHubSessionService {
  private readonly ttlSeconds: number;
  private readonly secure: boolean;
  private readonly domain: string | undefined;
  private readonly sameSite: 'lax' | 'strict' | 'none';

  constructor(
    @Inject(HUB_SESSION_MANAGER)
    private readonly hubSessionManager: IHubSessionManager,
    private readonly configService: ConfigService,
    private readonly createSessionRow: OAuthCreateSessionService,
    private readonly findSessionRow: OAuthFindSessionByIdService,
    private readonly sessionRepo: OAuthDrizzleSessionRepository,
    private readonly accessTokenLiveness: AccessTokenLivenessService,
  ) {
    const rawTtl = Number(
      this.configService.get<string>('OAUTH_SESSION_COOKIE_TTL', String(DEFAULT_TTL_SECONDS)),
    );
    // Guard against a non-numeric env value (e.g. OAUTH_SESSION_COOKIE_TTL='') which would
    // make Number() return NaN → an invalid row expiry, cookie expiry and JWT `exp`.
    this.ttlSeconds = Number.isFinite(rawTtl) ? rawTtl : DEFAULT_TTL_SECONDS;
    const configuredSecure =
      this.configService.get<string>('OAUTH_SESSION_COOKIE_SECURE', 'false') === 'true';
    this.domain = this.configService.get<string | undefined>('OAUTH_SESSION_COOKIE_DOMAIN');
    const rawSameSite = this.configService.get<string>('OAUTH_SESSION_COOKIE_SAME_SITE', 'lax');
    this.sameSite = rawSameSite === 'strict' || rawSameSite === 'none' ? rawSameSite : 'lax';

    // Browsers silently drop SameSite=None cookies that lack the Secure attribute.
    // When sameSite resolves to 'none', force secure=true regardless of the env var.
    // This is a hard requirement, not a best-effort: an insecure SameSite=None cookie
    // is invisible to the browser and the /authorize round-trip would silently break.
    this.secure = this.sameSite === 'none' ? true : configuredSecure;
  }

  signHubSession(sessionId: string, accountId: string, expiresAt: Date): string {
    return this.hubSessionManager.signHubSession(sessionId, accountId, expiresAt);
  }

  verifyHubSession(token: string): { sessionId: string; accountId: string } | null {
    return this.hubSessionManager.verifyHubSession(token);
  }

  /**
   * `expiresAt` is the one the session row was stored with (see `createSession`): the cookie
   * expiry and the JWT `exp` both derive from it, so the three can never disagree.
   */
  createSessionCookie(res: Response, sessionId: string, accountId: string, expiresAt: Date): void {
    const token = this.signHubSession(sessionId, accountId, expiresAt);
    res.cookie(COOKIE_NAME, token, {
      httpOnly: true,
      secure: this.secure,
      sameSite: this.sameSite,
      domain: this.domain,
      expires: expiresAt,
      path: '/',
    });
  }

  clearSessionCookie(res: Response): void {
    res.clearCookie(COOKIE_NAME, {
      httpOnly: true,
      secure: this.secure,
      sameSite: this.sameSite,
      domain: this.domain,
      path: '/',
    });
  }

  verifyAccessToken(accessToken: string): {
    jti: string;
    accountId: string;
    clientId: string | null;
    actorId: string | null;
  } | null {
    return this.hubSessionManager.verifyAccessToken(accessToken);
  }

  /**
   * Whether the access token is live for `accountId`: row present, not revoked, not expired and
   * bound to that account, and the account active. The rule has ONE source —
   * `AccessTokenLivenessService`, the same check every request and WebSocket handshake pass — so a
   * token that is rejected there can never mint a session here.
   */
  async isAccessTokenLive(jti: string, accountId: string): Promise<boolean> {
    try {
      await this.accessTokenLiveness.assertLive(jti, accountId);
      return true;
    } catch (error) {
      if (error instanceof InvalidTokenError) return false;
      throw error;
    }
  }

  /**
   * Inserts the session row for `accountId` and returns its id (the cookie `jti`) and the expiry
   * stored in the row: the single source of the session lifetime.
   */
  async createSession(accountId: string): Promise<{ sessionId: string; expiresAt: Date }> {
    const sessionId = randomUUID();
    const expiresAt = new Date(Date.now() + this.ttlSeconds * 1000);

    await this.createSessionRow.main({
      id: sessionId,
      accountId,
      isRevoked: false,
      expiresAt: expiresAt.toISOString(),
    });

    return { sessionId, expiresAt };
  }

  /**
   * Resolves a `hub_session` cookie value to its session, or null when the cookie fails
   * verification (signature, `typ`, expiry) or its row is missing, revoked, expired or bound to
   * another account. The row is read on every call.
   */
  async findLiveSession(
    cookieValue: string,
  ): Promise<{ sessionId: string; accountId: string } | null> {
    const verified = this.verifyHubSession(cookieValue);
    if (!verified) return null;

    const row = await this.findSessionRow.main(verified.sessionId);
    if (
      !row ||
      row.isRevoked ||
      row.accountId !== verified.accountId ||
      new Date(row.expiresAt).getTime() <= Date.now()
    ) {
      return null;
    }

    return verified;
  }

  /**
   * Revokes the session row named by a `hub_session` cookie value. Idempotent: an unverifiable
   * cookie, a missing row or an already revoked one is a no-op.
   */
  async revokeSessionByCookie(cookieValue: string): Promise<void> {
    const verified = this.verifyHubSession(cookieValue);
    if (!verified) return;

    await this.sessionRepo.update(
      { isRevoked: true },
      { queryStatement: { where: { id: { eq: verified.sessionId } } } },
    );
  }
}
