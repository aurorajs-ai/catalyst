/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccountTypeEnum } from '@api/graphql.js';
import { IamFindAccountByIdService } from '@app/iam/account/application/find/iam-find-account-by-id.service.js';
import { IamTwoFactorService } from '@app/iam/user/index.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';

export interface IamResetTwoFactorPayload {
  id: string;
}

@Injectable()
export class IamResetTwoFactorAccountHandler {
  constructor(
    private readonly findAccountByIdService: IamFindAccountByIdService,
    private readonly twoFactorService: IamTwoFactorService,
  ) {}

  /**
   * Administrator reset, guarded by its own permission at the transport. It is not an account
   * update, so the managedBy reservation does not apply (BR-IAM-ACCOUNT-014) and it works while the
   * capability is off; it revokes no token or session (BR-IAM-ACCOUNT-016 is untouched), so no
   * revoker is injected here.
   */
  async main(payload: IamResetTwoFactorPayload, handlerMeta?: HandlerMeta): Promise<boolean> {
    if (typeof payload.id !== 'string' || !payload.id) {
      throw new BadRequestException({ statusCode: 400, message: 'id must be a non-empty string' });
    }

    const account = await this.findAccountByIdService.main(payload.id, undefined, handlerMeta);
    if (!account) throw new NotFoundException(`IamAccount with id: ${payload.id}, not found`);
    if (account.type === IamAccountTypeEnum.SERVICE) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'A SERVICE account has no user and no two-factor authentication to reset',
      });
    }

    const summary = await this.twoFactorService.findSummaryByAccountId(account.id);
    if (!summary) {
      throw new BadRequestException({
        statusCode: 400,
        message: `IamAccount with id: ${account.id} has no user`,
      });
    }

    await this.twoFactorService.reset(summary.userId);

    return true;
  }
}
