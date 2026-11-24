/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount, IamTwoFactorEnrollment } from '@api/graphql.js';
import { iamTwoFactorError } from '@app/iam/shared/index.js';
import { IamTwoFactorService } from '@app/iam/user/index.js';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamEnrollTwoFactorMeAccountHandler {
  constructor(private readonly twoFactorService: IamTwoFactorService) {}

  /**
   * No @ApplySchema: there is no aggregate-shaped payload. The target is the token account's user
   * only (BR-IAM-ACCOUNT-009); 2FA stays inactive until the activation confirms a first code, and
   * nothing is revoked.
   */
  async main(currentAccount: IamAccount): Promise<IamTwoFactorEnrollment> {
    const owner = await this.twoFactorService.requireOwner(currentAccount.id);
    if (owner.isEnabled) throw iamTwoFactorError('twoFactorAlreadyEnabled');

    // Null: an activation landed between the read above and the conditional write.
    const enrollment = await this.twoFactorService.enroll(owner);
    if (!enrollment) throw iamTwoFactorError('twoFactorAlreadyEnabled');

    return enrollment;
  }
}
