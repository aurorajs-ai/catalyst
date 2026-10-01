import { Injectable } from '@nestjs/common';
import { OAuthHubSessionService } from '../../session/o-auth-hub-session.service.js';

/**
 * The ONLY place a hub session is created. Every sign-in factor ends here with an account id it
 * has already verified: today the credentials sign-in; a second factor, a magic link or an SSO
 * callback received by the backend would verify its own proof and call `main` the same way, so
 * the session rules (row, expiry, cookie) live in one place.
 *
 * It issues no token and writes no `OAuthCredential` row: a session is not a token grant.
 *
 * The active-account invariant is enforced by the credential verifier today (it answers `null`
 * for an inactive account). When a factor that does not go through the verifier arrives, the
 * check moves here — not before.
 */
@Injectable()
export class OAuthCompleteSignInService {
  constructor(private readonly hubSession: OAuthHubSessionService) {}

  async main(accountId: string): Promise<{ sessionId: string; expiresAt: Date }> {
    return this.hubSession.createSession(accountId);
  }
}
