/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount, IamTwoFactorRecoveryCodes } from '@api/graphql.js';
import { iamTwoFactorError, iamTwoFactorOutcomeError } from '@app/iam/shared/index.js';
import { IamTwoFactorService } from '@app/iam/user/index.js';
import { Injectable } from '@nestjs/common';

export interface IamActivateTwoFactorMePayload {
  code: string;
}

@Injectable()
export class IamActivateTwoFactorMeAccountHandler {
  constructor(private readonly twoFactorService: IamTwoFactorService) {}

  // No @ApplySchema, on purpose: the payload is not aggregate-shaped. The target comes from the
  // token account only (BR-IAM-ACCOUNT-009), never from the payload.
  async main(
    payload: IamActivateTwoFactorMePayload,
    currentAccount: IamAccount,
  ): Promise<IamTwoFactorRecoveryCodes> {
    // A code that is not even a string cannot be a guess: refused without counting an attempt.
    if (typeof payload.code !== 'string' || !payload.code) {
      throw iamTwoFactorError('invalidTwoFactorCode');
    }

    const owner = await this.twoFactorService.requireOwner(currentAccount.id);
    const result = await this.twoFactorService.activate(owner.userId, payload.code);
    if (result.outcome !== 'accepted') throw iamTwoFactorOutcomeError(result.outcome);

    return { recoveryCodes: result.recoveryCodes };
  }
}
