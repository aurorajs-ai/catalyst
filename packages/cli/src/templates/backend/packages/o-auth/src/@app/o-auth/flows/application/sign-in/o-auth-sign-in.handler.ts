// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects).
import {
  CREDENTIAL_VERIFIER,
  type ICredentialVerifier,
} from '@aurora/modules/authentication/domain/ports/index.js';
import {
  OAUTH_SECOND_FACTOR,
  type IOAuthSecondFactor,
} from '@bridges/o-auth/second-factor/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { InvalidGrantError, InvalidRequestError } from '../../domain/errors/index.js';
import type { OAuthSignInInput, OAuthSignInResult } from '../../domain/flows.types.js';
import { OAuthCompleteSignInService } from './services/o-auth-complete-sign-in.service.js';

/**
 * Handler of `POST /api/o-auth/sign-in`: verifies a username and password and then either creates
 * a hub session through the convergence point (no second factor needed) or hands back the next
 * step and a challenge (a second factor is needed; no session exists yet). It issues no token.
 *
 * Whether a second factor is needed is not decided here: the `OAUTH_SECOND_FACTOR` port answers
 * it, so this handler holds no two-factor policy. A second step finishes through
 * `OAuthSignInTwoFactorHandler` or the enrollment handlers.
 *
 * Verification is delegated to the `CREDENTIAL_VERIFIER` port, which owns lockout, timing
 * equalization and the inactive-account rejection (BR-IAM-USER-003/004): there is no second
 * verification path. Every failure it reports collapses to `null`, answered here with the same
 * non-enumerating `invalid_grant` the token endpoint uses.
 */
@Injectable()
export class OAuthSignInHandler {
  constructor(
    @Inject(CREDENTIAL_VERIFIER)
    private readonly credentialVerifier: ICredentialVerifier,
    @Inject(OAUTH_SECOND_FACTOR)
    private readonly secondFactor: IOAuthSecondFactor,
    private readonly completeSignIn: OAuthCompleteSignInService,
  ) {}

  async main(input: OAuthSignInInput): Promise<OAuthSignInResult> {
    const username = input.username?.trim();
    const password = input.password;
    if (!username || !password) throw new InvalidRequestError();

    const verified = await this.credentialVerifier.verify(username, password);
    if (!verified) throw new InvalidGrantError();

    const next = await this.secondFactor.begin(verified.accountId);
    if (next.step !== 'none') {
      return { kind: 'second-factor', step: next.step, challenge: next.challenge };
    }

    const { sessionId, expiresAt } = await this.completeSignIn.main(verified.accountId);
    return { kind: 'session', accountId: verified.accountId, sessionId, expiresAt };
  }
}
