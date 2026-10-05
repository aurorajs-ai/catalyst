import { Injectable } from '@nestjs/common';
import { OAuthHubSessionService } from '../../session/o-auth-hub-session.service.js';

/**
 * The ONLY place a hub session is created. Every sign-in factor ends here with an account id it
 * has already verified: the credentials sign-in (for a user that needs no second factor) and the
 * second factor (a TOTP code, a recovery code or a forced-enrollment confirmation, each verified
 * through the `OAUTH_SECOND_FACTOR` port) call `main` the same way. A magic link or an SSO
 * callback received by the backend would do likewise, so the session rules (row, expiry, cookie)
 * live in one place.
 *
 * It issues no token and writes no `OAuthCredential` row: a session is not a token grant.
 *
 * The active-account invariant is enforced upstream: the credential verifier answers `null` for an
 * inactive account, and the second factor refuses a challenge whose account is no longer active.
 * A factor that reaches this service without either of them would have to move the check here.
 */
@Injectable()
export class OAuthCompleteSignInService {
  constructor(private readonly hubSession: OAuthHubSessionService) {}

  async main(accountId: string): Promise<{ sessionId: string; expiresAt: Date }> {
    return this.hubSession.createSession(accountId);
  }
}
