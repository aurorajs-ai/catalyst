/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount } from '@api/graphql.js';
import {
  IamRegenerateTwoFactorRecoveryCodesMeAccountDto,
  IamTwoFactorRecoveryCodesDto,
} from '@api/iam/account/index.js';
import { IamRegenerateTwoFactorRecoveryCodesMeAccountHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] account')
@Controller('iam/account/regenerate-two-factor-recovery-codes-me')
@Auth()
export class IamRegenerateTwoFactorRecoveryCodesMeAccountController {
  constructor(private readonly handler: IamRegenerateTwoFactorRecoveryCodesMeAccountHandler) {}

  @Post()
  @ApiOperation({ summary: 'Replace the recovery codes, presenting a valid code' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: IamTwoFactorRecoveryCodesDto,
  })
  async main(
    @Body() payload: IamRegenerateTwoFactorRecoveryCodesMeAccountDto,
    @CurrentAccount() currentAccount: IamAccount,
  ): Promise<IamTwoFactorRecoveryCodesDto> {
    return await this.handler.main({ code: payload.code }, currentAccount);
  }
}
