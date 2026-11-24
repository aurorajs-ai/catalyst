/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { IamDisableTwoFactorMeAccountDto } from '@api/iam/account/index.js';
import { IamDisableTwoFactorMeAccountHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] account')
@Controller('iam/account/disable-two-factor-me')
@Auth()
export class IamDisableTwoFactorMeAccountController {
  constructor(private readonly handler: IamDisableTwoFactorMeAccountHandler) {}

  @Post()
  @ApiOperation({ summary: 'Disable two-factor authentication with a code or a recovery code' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(
    @Body() payload: IamDisableTwoFactorMeAccountDto,
    @CurrentAccount() currentAccount: IamAccount,
  ): Promise<boolean> {
    return await this.handler.main(
      { code: payload.code, recoveryCode: payload.recoveryCode },
      currentAccount,
    );
  }
}
