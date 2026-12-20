import { OAuthRevokeAccountSessionsService } from '@app/o-auth/flows/index.js';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import type { IIamAccountSessionRevoker } from '@bridges/iam/account-session/index.js';
import { Injectable } from '@nestjs/common';

/**
 * Supplies IAM with the account-wide revocation it triggers on deactivation and password change.
 * Failures are not swallowed: IAM runs this in the same request as its write, so a failed
 * revocation is a visible failed request, never a silently surviving session.
 */
@Injectable()
export class OAuthAccountSessionRevokerAdapter implements IIamAccountSessionRevoker {
  constructor(private readonly revokeAccountSessions: OAuthRevokeAccountSessionsService) {}

  async revokeAllForAccounts(accountIds: string[], options?: RepositoryOptions): Promise<void> {
    await this.revokeAccountSessions.main(accountIds, options);
  }
}
