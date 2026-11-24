/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { iamTwoFactorError, iamTwoFactorOutcomeError } from '@app/iam/shared/index.js';
import { IamTwoFactorService } from '@app/iam/user/index.js';
import { Injectable } from '@nestjs/common';

export interface IamDisableTwoFactorMePayload {
  code?: string | null;
  recoveryCode?: string | null;
}

const isProof = (value: unknown): value is string => typeof value === 'string' && value !== '';

@Injectable()
export class IamDisableTwoFactorMeAccountHandler {
  constructor(private readonly twoFactorService: IamTwoFactorService) {}

  // No @ApplySchema, on purpose: the payload is not aggregate-shaped. Revokes nothing.
  async main(payload: IamDisableTwoFactorMePayload, currentAccount: IamAccount): Promise<boolean> {
    // Exactly one proof; anything else is not a guess, so it is refused without counting.
    const { code, recoveryCode } = payload;
    if (isProof(code) === isProof(recoveryCode)) throw iamTwoFactorError('invalidTwoFactorCode');
    const proof = isProof(code) ? { code } : { recoveryCode: recoveryCode as string };

    const owner = await this.twoFactorService.requireOwner(currentAccount.id);
    if (!owner.isEnabled) throw iamTwoFactorError('twoFactorNotEnabled');
    // Checked before the proof: under the forced policy even a valid code cannot disable.
    if (await this.twoFactorService.isPolicyRequired())
      throw iamTwoFactorError('twoFactorRequired');

    const result = await this.twoFactorService.disable(owner.userId, proof);
    if (result.outcome !== 'accepted') throw iamTwoFactorOutcomeError(result.outcome);

    return true;
  }
}
