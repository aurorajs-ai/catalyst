/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount } from '@api/graphql.js';
import {
  IamActivateTwoFactorMeAccountDto,
  IamTwoFactorRecoveryCodesDto,
} from '@api/iam/account/index.js';
import { IamActivateTwoFactorMeAccountHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] account')
@Controller('iam/account/activate-two-factor-me')
@Auth()
export class IamActivateTwoFactorMeAccountController {
  constructor(private readonly handler: IamActivateTwoFactorMeAccountHandler) {}

  @Post()
  @ApiOperation({ summary: 'Activate two-factor authentication with a first valid code' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: IamTwoFactorRecoveryCodesDto,
  })
  async main(
    @Body() payload: IamActivateTwoFactorMeAccountDto,
    @CurrentAccount() currentAccount: IamAccount,
  ): Promise<IamTwoFactorRecoveryCodesDto> {
    // Only the code is forwarded: any other key of the body (an `id`, say) is dropped here and
    // can never select the target.
    return await this.handler.main({ code: payload.code }, currentAccount);
  }
}
