/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount, IamTwoFactorRecoveryCodes } from '@api/graphql.js';
import { iamTwoFactorError, iamTwoFactorOutcomeError } from '@app/iam/shared/index.js';
import { IamTwoFactorService } from '@app/iam/user/index.js';
import { Injectable } from '@nestjs/common';

export interface IamRegenerateTwoFactorRecoveryCodesMePayload {
  code: string;
}

@Injectable()
export class IamRegenerateTwoFactorRecoveryCodesMeAccountHandler {
  constructor(private readonly twoFactorService: IamTwoFactorService) {}

  // No @ApplySchema, on purpose: the payload is not aggregate-shaped. Only a TOTP code is offered:
  // a recovery code belongs to the very set this operation replaces (BR: regeneration needs TOTP).
  async main(
    payload: IamRegenerateTwoFactorRecoveryCodesMePayload,
    currentAccount: IamAccount,
  ): Promise<IamTwoFactorRecoveryCodes> {
    if (typeof payload.code !== 'string' || !payload.code) {
      throw iamTwoFactorError('invalidTwoFactorCode');
    }

    const owner = await this.twoFactorService.requireOwner(currentAccount.id);
    const result = await this.twoFactorService.regenerate(owner.userId, payload.code);
    if (result.outcome !== 'accepted') throw iamTwoFactorOutcomeError(result.outcome);

    return { recoveryCodes: result.recoveryCodes };
  }
}
