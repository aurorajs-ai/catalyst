import {
  OAuthCreateBrowserSessionHandler,
  OAuthDrizzleBrowserSessionRepository,
  OAuthFindBrowserSessionByIdService,
  OAuthFindBrowserSessionService,
  OAuthUpdateBrowserSessionByIdHandler,
} from '@app/o-auth/browser-session/index.js';
import type { QueryStatement } from '@aurorajs.dev/core-back';
import { Crypt } from '@aurorajs.dev/core-back';
// Sub-barrel import: the '@aurora/modules' root barrel evaluates AuthenticationModule, which
// HR-MODGRAPH-001 requires stay a leaf.
import {
  BROWSER_SESSION_RESOLUTION_KIND,
  type BrowserSessionResolution,
} from '@aurora/modules/authentication/domain/ports/index.js';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import { OAuthBrowserSessionIssuerService } from './o-auth-browser-session-issuer.service.js';

const DEFAULT_TTL_SECONDS = '43200';

/** An access token that expires within this margin is renewed before it is used. */
const RENEWAL_MARGIN_MS = 30_000;
/** Bounds how long a renewal that never finished blocks the next one. */
const RENEWAL_LEASE_MS = 10_000;
const RENEWAL_POLL_MS = 100;

export interface OAuthOpenBrowserSessionInput {
  accountId: string;
  accessToken: string;
  refreshToken: string;
  /** Lifetime of the access token in seconds, as the issuer states it. */
  expiresIn: number;
}

export interface OAuthOpenedBrowserSession {
  /** Value of the session cookie. Only its digest is stored, so it cannot be read back. */
  sessionToken: string;
  identityKey: string;
  expiresAt: Date;
}

/** Who sent the request that needs a renewal; the issuer records it in its audit. */
export interface OAuthBrowserSessionClient {
  ipAddress: string | null;
  userAgent: string | null;
}

/** Who a session acts as. Holds no token. */
export interface OAuthBrowserSessionIdentity {
  accountId: string;
  /** The operator behind an impersonation. */
  actorAccountId: string | null;
  identityKey: string;
  expiresAt: Date;
}

/** An impersonation token that the flow has just issued. */
export interface OAuthBrowserSessionImpersonation {
  accountId: string;
  accessToken: string;
  /** Lifetime of the token in seconds, as the flow states it. */
  expiresIn: number;
}

export type OAuthBrowserSessionResolution =
  | {
      kind: typeof BROWSER_SESSION_RESOLUTION_KIND.RESOLVED;
      session: Extract<BrowserSessionResolution, { kind: 'resolved' }>['session'] &
        OAuthBrowserSessionIdentity;
    }
  | { kind: typeof BROWSER_SESSION_RESOLUTION_KIND.UNAVAILABLE }
  /** `endedNow` is true when this resolution is the one that ended the session. */
  | { kind: typeof BROWSER_SESSION_RESOLUTION_KIND.ENDED; endedNow: boolean };

/** A row as the services read it, tokens in ciphertext; the API type describes the masked one. */
type SessionRow = NonNullable<
  Awaited<ReturnType<OAuthDrizzleBrowserSessionRepository['claimRenewalLease']>>
>;

@Injectable()
export class OAuthBrowserSessionService {
  private readonly logger = new Logger(OAuthBrowserSessionService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly createHandler: OAuthCreateBrowserSessionHandler,
    private readonly findService: OAuthFindBrowserSessionService,
    private readonly findByIdService: OAuthFindBrowserSessionByIdService,
    private readonly updateHandler: OAuthUpdateBrowserSessionByIdHandler,
    private readonly repository: OAuthDrizzleBrowserSessionRepository,
    private readonly issuer: OAuthBrowserSessionIssuerService,
  ) {}

  /**
   * @rule BR-OAUTH-ACCESSTOKEN-004 — the client of the issuer is the one place that stores an
   * access token: encrypted, by the `encrypted` type of the handler schema.
   * @rule BR-OAUTH-BROWSERSESSION-001 — only the digest of the identifier is stored.
   * @rule BR-OAUTH-BROWSERSESSION-002 — the expiry is fixed here and nothing moves it.
   */
  async open(input: OAuthOpenBrowserSessionInput): Promise<OAuthOpenedBrowserSession> {
    const sessionToken = randomBytes(32).toString('base64url');
    const identityKey = newIdentityKey();
    const ttlSeconds = Number(
      this.configService.get<string>('OAUTH_BROWSER_SESSION_TTL_SECONDS', DEFAULT_TTL_SECONDS),
    );
    const expiresAt = new Date(Date.now() + ttlSeconds * 1000);

    await this.createHandler.main({
      id: randomUUID(),
      tokenHash: digest(sessionToken),
      accountId: input.accountId,
      accessToken: input.accessToken,
      refreshToken: input.refreshToken,
      accessTokenExpiresAt: new Date(Date.now() + input.expiresIn * 1000).toISOString(),
      identityKey,
      isRevoked: false,
      expiresAt: expiresAt.toISOString(),
    });

    return { sessionToken, identityKey, expiresAt };
  }

  /** `refusedAccessToken` is a token that an earlier resolution gave and that was not accepted. */
  async resolve(
    sessionToken: string,
    client: OAuthBrowserSessionClient,
    refusedAccessToken?: string,
  ): Promise<OAuthBrowserSessionResolution> {
    let row = await this.findByToken(sessionToken);
    if (!row || row.isRevoked) return ended(false);

    if (new Date(row.expiresAt).getTime() <= Date.now()) {
      await this.endRow(row.id);
      return ended(true);
    }

    if (row.impersonationAccessToken) {
      if (this.isImpersonationLive(row, refusedAccessToken)) return this.toResolved(row);

      row = await this.restoreOperator(row);
      if (!row || row.isRevoked) return ended(false);
    }

    return isFresh(row) ? this.toResolved(row) : this.renew(row, client);
  }

  /**
   * Makes the session act as the target of an impersonation, under a new identity key. Null when
   * the session is no longer under `identityKey`, the identity that asked for the impersonation.
   * The expiry of the session does not move.
   *
   * @rule BR-OAUTH-BROWSERSESSION-004
   */
  async startImpersonation(
    sessionToken: string,
    identityKey: string,
    impersonation: OAuthBrowserSessionImpersonation,
  ): Promise<OAuthBrowserSessionIdentity | null> {
    const row = await this.findByToken(sessionToken);
    if (!row) return null;

    const started = await this.repository.replaceIdentity(row.id, identityKey, {
      identityKey: newIdentityKey(),
      impersonatedAccountId: impersonation.accountId,
      impersonationAccessToken: Crypt.encryptWithAuroraPublicKey(impersonation.accessToken),
      impersonationExpiresAt: new Date(Date.now() + impersonation.expiresIn * 1000).toISOString(),
    });
    return started && identityOf(started);
  }

  /**
   * Returns the session to the operator and revokes the impersonation token, best-effort. A
   * session with no impersonation is left as it is. Null when the session is no longer under
   * `identityKey`.
   */
  async endImpersonation(
    sessionToken: string,
    identityKey: string,
  ): Promise<OAuthBrowserSessionIdentity | null> {
    const row = await this.findByToken(sessionToken);
    if (!row || row.isRevoked || row.identityKey !== identityKey) return null;
    if (!row.impersonationAccessToken) return identityOf(row);

    const restored = await this.repository.replaceIdentity(row.id, identityKey, operatorIdentity());
    if (!restored) return null;

    await this.revokeImpersonation(row);
    return identityOf(restored);
  }

  /** Ends the session of a cookie value and revokes its tokens. Idempotent. */
  async end(sessionToken: string): Promise<void> {
    const row = await this.findByToken(sessionToken);
    if (!row || row.isRevoked) return;

    await this.endRow(row.id);
  }

  /**
   * One request renews while the others, of this instance or of another, wait for its result. No
   * transaction is open during the grant: the lease is a column, not a row lock.
   *
   * @rule BR-OAUTH-BROWSERSESSION-005
   */
  private async renew(
    stale: SessionRow,
    client: OAuthBrowserSessionClient,
  ): Promise<OAuthBrowserSessionResolution> {
    let claimed = await this.repository.claimRenewalLease(stale.id, RENEWAL_LEASE_MS);

    while (!claimed) {
      await sleep(RENEWAL_POLL_MS);
      const row = await this.findRow(stale.id);
      if (!row || row.isRevoked) return ended(false);
      if (row.accessToken !== stale.accessToken) return this.toResolved(row);
      // A free lease with the same token: the holder of the lease could not renew.
      if (!row.renewalLeaseExpiresAt) return { kind: BROWSER_SESSION_RESOLUTION_KIND.UNAVAILABLE };

      claimed = await this.repository.claimRenewalLease(stale.id, RENEWAL_LEASE_MS);
    }

    return this.renewClaimed(claimed, client);
  }

  /**
   * @rule BR-OAUTH-REFRESHTOKEN-002 — the refresh token is single-use and its reuse revokes the
   * chain, so only the holder of the lease presents it, taken from the row that the claim returned.
   * @rule BR-OAUTH-ACCESSTOKEN-004 — the new pair is stored encrypted.
   */
  private async renewClaimed(
    row: SessionRow,
    client: OAuthBrowserSessionClient,
  ): Promise<OAuthBrowserSessionResolution> {
    if (isFresh(row)) {
      await this.releaseLease(row.id);
      return this.toResolved(row);
    }

    const refreshToken = this.decrypt(row.refreshToken);
    if (refreshToken === null) return this.endRefused(row.id);

    // Read before the grant: the stored expiry must never be later than the real one.
    const requestedAt = Date.now();
    const grant = await this.issuer.refresh(refreshToken, client);

    if (grant.kind === 'refused') return this.endRefused(row.id);
    if (grant.kind === 'unavailable') {
      await this.releaseLease(row.id);
      return { kind: BROWSER_SESSION_RESOLUTION_KIND.UNAVAILABLE };
    }

    const stored = await this.storeRenewedPair(row.id, {
      accessToken: grant.accessToken,
      refreshToken: grant.refreshToken,
      accessTokenExpiresAt: new Date(requestedAt + grant.expiresIn * 1000).toISOString(),
    });
    if (!stored) {
      // Signed out during the grant: the sign-out revoked the previous pair, not this one.
      await this.issuer.revoke(grant.refreshToken);
      return ended(false);
    }

    return {
      kind: BROWSER_SESSION_RESOLUTION_KIND.RESOLVED,
      // The pair of the signed-in account: an impersonation is never renewed.
      session: {
        accessToken: grant.accessToken,
        accountId: row.accountId,
        actorAccountId: null,
        identityKey: row.identityKey,
        expiresAt: new Date(row.expiresAt),
      },
    };
  }

  /** One `UPDATE` stores the pair and clears the lease; false when the session is revoked. */
  private async storeRenewedPair(
    id: string,
    pair: { accessToken: string; refreshToken: string; accessTokenExpiresAt: string },
  ): Promise<boolean> {
    try {
      const stored = await this.updateHandler.main(
        { id, ...pair, renewalLeaseExpiresAt: null },
        { where: { isRevoked: { eq: false } } },
      );
      return Boolean(stored);
    } catch (error) {
      if (error instanceof NotFoundException) return false;
      throw error;
    }
  }

  private async releaseLease(id: string): Promise<void> {
    await this.updateHandler.main({ id, renewalLeaseExpiresAt: null });
  }

  /** The session cannot continue and there is no token that the issuer would still accept. */
  private async endRefused(id: string): Promise<OAuthBrowserSessionResolution> {
    // A sign-out during the grant also makes the issuer refuse: the session was already over.
    const row = (await this.findRow(id))!;
    await this.updateHandler.main({ id, isRevoked: true, renewalLeaseExpiresAt: null });
    if (row.isRevoked) return ended(false);

    await this.revokeImpersonation(row);
    return ended(true);
  }

  private async findByToken(sessionToken: string): Promise<SessionRow | null> {
    const queryStatement: QueryStatement = { where: { tokenHash: { eq: digest(sessionToken) } } };
    return (await this.findService.main(queryStatement)) as unknown as SessionRow | null;
  }

  private async findRow(id: string): Promise<SessionRow | null> {
    return (await this.findByIdService.main(id)) as unknown as SessionRow | null;
  }

  private isImpersonationLive(row: SessionRow, refusedAccessToken?: string): boolean {
    if (new Date(row.impersonationExpiresAt!).getTime() <= Date.now()) return false;

    return (
      refusedAccessToken === undefined ||
      this.decrypt(row.impersonationAccessToken!) !== refusedAccessToken
    );
  }

  /**
   * One conditional `UPDATE`, so concurrent requests restore once; all of them then read the
   * operator under a key that no client holds yet, and none of them runs.
   *
   * @rule BR-OAUTH-BROWSERSESSION-004
   */
  private async restoreOperator(row: SessionRow): Promise<SessionRow | null> {
    await this.repository.replaceIdentity(row.id, row.identityKey, operatorIdentity());
    return this.findRow(row.id);
  }

  private async toResolved(row: SessionRow): Promise<OAuthBrowserSessionResolution> {
    const accessToken = this.decrypt(row.impersonationAccessToken ?? row.accessToken);
    if (accessToken === null) {
      await this.markRevoked(row.id);
      return ended(true);
    }

    return {
      kind: BROWSER_SESSION_RESOLUTION_KIND.RESOLVED,
      session: { accessToken, ...identityOf(row) },
    };
  }

  private async endRow(id: string): Promise<void> {
    await this.markRevoked(id);

    // Read after the row is revoked: from here no renewal can store another pair, and no
    // impersonation can start. The purge may have deleted the row in between.
    const row = await this.findRow(id);
    if (row) await this.revokeTokens(row);
  }

  /**
   * Revokes at the issuer the tokens of a row that is over, best-effort. They arrive encrypted; one
   * that the key pair cannot read is left to expire.
   */
  async revokeTokens(
    row: Pick<SessionRow, 'refreshToken' | 'impersonationAccessToken'>,
  ): Promise<void> {
    await this.revokeImpersonation(row);
    const refreshToken = this.decrypt(row.refreshToken);
    if (refreshToken !== null) await this.issuer.revoke(refreshToken);
  }

  private async revokeImpersonation(
    row: Pick<SessionRow, 'impersonationAccessToken'>,
  ): Promise<void> {
    if (!row.impersonationAccessToken) return;

    const token = this.decrypt(row.impersonationAccessToken);
    if (token !== null) await this.issuer.revoke(token, 'access_token');
  }

  private async markRevoked(id: string): Promise<void> {
    await this.updateHandler.main({ id, isRevoked: true });
  }

  /** Null when the key pair cannot read the value: the session it belongs to is over. */
  private decrypt(ciphertext: string): string | null {
    try {
      return Crypt.decryptWithAuroraPrivateKey(ciphertext);
    } catch {
      this.logger.warn('A browser session token cannot be decrypted with the current key pair.');
      return null;
    }
  }
}

function ended(endedNow: boolean): OAuthBrowserSessionResolution {
  return { kind: BROWSER_SESSION_RESOLUTION_KIND.ENDED, endedNow };
}

function newIdentityKey(): string {
  return randomBytes(32).toString('base64url');
}

/** The values that put a session back under the signed-in account. */
function operatorIdentity() {
  return {
    identityKey: newIdentityKey(),
    impersonatedAccountId: null,
    impersonationAccessToken: null,
    impersonationExpiresAt: null,
  };
}

function identityOf(row: SessionRow): OAuthBrowserSessionIdentity {
  const impersonating = Boolean(row.impersonationAccessToken);
  return {
    accountId: impersonating ? row.impersonatedAccountId! : row.accountId,
    actorAccountId: impersonating ? row.accountId : null,
    identityKey: row.identityKey,
    expiresAt: new Date(row.expiresAt),
  };
}

function isFresh(row: SessionRow): boolean {
  return new Date(row.accessTokenExpiresAt).getTime() - Date.now() > RENEWAL_MARGIN_MS;
}

function digest(sessionToken: string): string {
  return createHash('sha256').update(sessionToken).digest('hex');
}
