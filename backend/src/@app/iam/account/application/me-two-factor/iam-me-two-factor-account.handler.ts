/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount, IamTwoFactorStatus } from '@api/graphql.js';
import { IamTwoFactorService } from '@app/iam/user/index.js';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamMeTwoFactorAccountHandler {
  constructor(private readonly twoFactorService: IamTwoFactorService) {}

  /**
   * Live status of the token account: availability and policy are read now, not taken from the
   * cached principal, so an operator flipping the switch shows up on the next call. The policy is
   * not even read while the capability is off (it has no effect then). An account without user
   * (SERVICE) answers an all-off status instead of an error: the profile just hides the block.
   */
  async main(currentAccount: IamAccount): Promise<IamTwoFactorStatus> {
    const isAvailable = this.twoFactorService.isAvailable();
    const isRequired = isAvailable && (await this.twoFactorService.isPolicyRequired());
    const summary = await this.twoFactorService.findSummaryByAccountId(currentAccount.id);

    return {
      isAvailable,
      isRequired,
      isEnabled: summary?.isEnabled ?? false,
      remainingRecoveryCodes: summary?.remainingRecoveryCodes ?? 0,
    };
  }
}
